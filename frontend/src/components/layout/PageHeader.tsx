"use client";

import styled from "styled-components";
import { s } from "@/styles/scale";

// Title row at the top of every signed-in page (template EmployerDashboard): title, one line, actions.

type PageHeaderProps = { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode };

export default function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <Row>
      <div>
        <Title>{title}</Title>
        {subtitle && <Subtitle>{subtitle}</Subtitle>}
      </div>
      {actions && <Actions>{actions}</Actions>}
    </Row>
  );
}

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  /* Top-aligned: buttons line up with the title, not the subtitle. */
  align-items: flex-start;
  gap: ${s(16)};
  flex-wrap: wrap;
`;

const Title = styled.h1`
  margin: 0;
  font-size: ${s(24)};
  line-height: ${s(32)};
  font-weight: 700;
  letter-spacing: -0.01em;
`;

const Subtitle = styled.p`
  margin: 0;
  font-size: ${s(14)};
  line-height: ${s(20)};
  color: var(--muted);
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(12)};

  /* 36px header buttons (the page default is 48). */
  .ant-btn {
    height: 36px;
  }
`;
