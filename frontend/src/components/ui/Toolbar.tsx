"use client";

import { ConfigProvider } from "antd";
import styled from "styled-components";
import { s } from "@/styles/scale";

// List toolbar (compact layout): tabs / filters on the left, search on the right, one row. Controls inside
// are 36px / 14px (user: the 40px form size looked heavy here); the page header keeps 40px.

type ToolbarProps = {
  /** Tabs or filter Selects. */
  start?: React.ReactNode;
  /** Usually the search Input. */
  end?: React.ReactNode;
};

const TOOLBAR_THEME = { token: { controlHeight: 36, fontSize: 14 } };

export default function Toolbar({ start, end }: ToolbarProps) {
  return (
    <ConfigProvider theme={TOOLBAR_THEME}>
      <Bar>
        {start && <Start>{start}</Start>}
        {end && <End>{end}</End>}
      </Bar>
    </ConfigProvider>
  );
}

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${s(12)};
`;

const Start = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${s(8)};
  min-width: 0;

  > .ant-select {
    width: ${s(168)};
  }
`;

/* Search: fixed comfortable width; takes the whole row on narrow screens. */
const End = styled.div`
  flex: 0 1 ${s(320)};
  min-width: ${s(200)};
  margin-left: auto;

  @media (max-width: 640px) {
    flex-basis: 100%;
  }
`;
