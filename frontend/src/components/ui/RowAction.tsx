"use client";

import { Button, type ButtonProps } from "antd";
import styled from "styled-components";
import { s } from "@/styles/scale";

type RowActionProps = Omit<ButtonProps, "size"> & {
  /** Scaled px. Same width on every row so the actions column lines up (Edit / Hide vs Show…). */
  width?: number;
  /** Template's ghost button (.btn-g): muted text until hovered, for the secondary action. */
  quiet?: boolean;
};

/** Small button for a table row's actions column. */
export default function RowAction({ width = 64, quiet = false, ...props }: RowActionProps) {
  return <Styled {...props} size="small" type={quiet ? "text" : props.type} $width={width} $quiet={quiet} />;
}

const Styled = styled(Button)<{ $width: number; $quiet: boolean }>`
  && {
    width: ${({ $width }) => s($width)};
    justify-content: center;
  }

  ${({ $quiet }) =>
    $quiet &&
    `
    &&:not(:disabled) {
      color: var(--muted);
    }

    &&:not(:disabled):hover,
    &&:not(:disabled):focus-visible {
      color: var(--ink);
    }
  `}
`;
