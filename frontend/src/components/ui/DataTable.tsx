"use client";

import styled from "styled-components";
import { dvh, s } from "@/styles/scale";

// Plain semantic table in the template look (.tbl): sunken caps header, row lines, soft row hover.
// Rule (user): first column left, the rest centered — row actions use justify-content: center.
// Wrap in <TableScroll> so wide tables scroll sideways on phones instead of the page.

/** Row height that makes a 10-row page fill the screen with no page scroll (user): (viewport − everything that
 *  isn't a row, measured ≈ 277 scaled px + a little safety = 284) / 10. Rows grow with the screen instead of a
 *  fixed extra (a fixed +10px pushed 1280×720 ~80px past the screen). Never shorter than a 26px table button +
 *  padding (a ~600px-tall laptop window still fits), never taller than 60px. Shared with MasterList. */
export const FIT_ROW_HEIGHT = `clamp(calc(26px + 2 * ${s(4)}), calc((${dvh(100)} - ${s(284)}) / 10), ${s(60)})`;

/** Clicks on these inside a row do their own job and must not also open the row. */
const INTERACTIVE = "button, a, input, textarea, select, label, [role='button'], [role='menuitem'], .ant-select";

/**
 * Spread on a body <tr> so a click (or Enter / Space when the row has focus) opens that record (user: every
 * table). Buttons, links and inputs inside the row keep their own action. `label` names the row for screen
 * readers, e.g. "Open TechNova Labs".
 */
export function rowOpenProps(open: () => void, label: string) {
  return {
    "data-open": "",
    tabIndex: 0,
    "aria-label": label,
    onClick: (e: React.MouseEvent<HTMLTableRowElement>) => {
      if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
      // Selecting text (e.g. to copy an email) is not a click on the row.
      if (window.getSelection()?.toString()) return;
      open();
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLTableRowElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    },
  };
}

export const TableScroll = styled.div`
  overflow-x: auto;
`;

/** Blank rows that keep a short page (last page, loading) as tall as a full one, so the card and pager never
 *  jump between pages (user: every page the same size). */
export function FillerRows({ count, colSpan }: { count: number; colSpan: number }) {
  return Array.from({ length: Math.max(0, count) }, (_, i) => (
    <FillerRow key={i} aria-hidden>
      <td colSpan={colSpan} />
    </FillerRow>
  ));
}

const FillerRow = styled.tr`
  && td {
    border-bottom: 0;
  }
`;

// Fixed layout: column widths come from the table's <colgroup>, not from each page's content, so columns don't
// shift between pages (user). Long first-column text is cut with "…".
const DataTable = styled.table`
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: ${s(14)};
  line-height: ${s(20)};

  th {
    text-align: left;
    padding: ${s(6)} ${s(16)};
    background: var(--sunken);
    color: var(--muted);
    font-size: ${s(12)};
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }

  td {
    /* Acts as a minimum: rows without buttons stay as tall as rows with them (compact 48px rows). */
    height: ${FIT_ROW_HEIGHT};
    padding: ${s(4)} ${s(16)};
    border-bottom: 1px solid var(--line);
    vertical-align: middle;
  }

  /* Small buttons in rows are 26px (28 elsewhere) so short screens still fit 10 rows. */
  td .ant-btn-sm {
    height: 26px;
  }

  td:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* First column (name / email) reads left; short values (badges, dates, numbers, actions) are centered. */
  th:not(:first-child),
  td:not(:first-child) {
    text-align: center;
  }

  tbody tr:last-child td {
    border-bottom: 0;
  }

  tbody tr {
    transition: background var(--motion-fast) var(--motion-ease);
  }

  /* Filler rows (aria-hidden) are empty space: no hover, or the blank area lights up. */
  tbody tr:not([aria-hidden="true"]):hover {
    background: var(--glass2);
  }

  /* Rows that open their record (rowOpenProps). */
  tbody tr[data-open] {
    cursor: pointer;
  }

  tbody tr[data-open]:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: -2px;
    background: var(--glass2);
  }
`;

export default DataTable;
