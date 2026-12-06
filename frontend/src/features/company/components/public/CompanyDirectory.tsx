"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Button, Pagination } from "antd";
import { Building2, Factory, Search } from "lucide-react";
import styled from "styled-components";
import ErrorState from "@/components/ui/ErrorState";
import Glow from "@/components/ui/Glow";
import { Card, Glass, Small, Wrap } from "@/components/ui/PublicParts";
import { ROUTES } from "@/config/constants";
import { MasterPicker } from "@/features/masterdata";
import { formatCount } from "@/lib/format";
import { fadeRise, stagger } from "@/styles/motion";
import { usePublicCompaniesQuery } from "../../api/companyApi";
import {
  DIRECTORY_PAGE_SIZE,
  directoryHref,
  parseDirectory,
  toDirectoryParams,
  type DirectoryState,
} from "../../utils/directoryUrl";
import CompanyCard, { CompanyCardSkeleton } from "./CompanyCard";
import { p } from "@/styles/scale";

// Public company list (/companies, no template: same language as the job search). VERIFIED companies only,
// most open jobs first (backend order). The URL is the state.

export default function CompanyDirectory() {
  const router = useRouter();
  const params = useSearchParams();
  const state = parseDirectory(new URLSearchParams(params.toString()));
  const { data, isFetching, isLoading, error, refetch } = usePublicCompaniesQuery(toDirectoryParams(state));

  const go = (next: DirectoryState, scroll = false) => router.replace(directoryHref(next), { scroll });
  const total = data?.totalItems ?? 0;
  const filtered = !!state.q || !!state.industryId;
  const heading = data
    ? `${formatCount(total)} ${filtered ? "" : "verified "}${total === 1 ? "company" : "companies"}${
        state.q ? ` for “${state.q}”` : ""
      }${state.industryName ? ` in ${state.industryName}` : ""}`
    : "Loading companies…";

  return (
    <Page>
      <Top>
        <Glow tone="a" size={520} top={-260} left={80} opacity={0.2} />
        <Wrap style={{ position: "relative" }}>
          <Intro>
            <h1>Companies hiring on Kaamsathi</h1>
            <Small>Every company here is checked by our team before it can post a job.</Small>
          </Intro>
          {/* key: a back/forward navigation re-seeds the box from the URL. */}
          <SearchBar
            key={`${state.q}|${state.industryId}`}
            initial={state}
            onSearch={(next) => go({ ...state, ...next, page: 0 })}
          />
        </Wrap>
      </Top>

      <Main aria-busy={isFetching}>
        <Head>
          <H2 aria-live="polite">{heading}</H2>
          <Small>Most open jobs first.</Small>
        </Head>

        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : isLoading ? (
          <Grid>
            {Array.from({ length: 6 }, (_, i) => (
              <CompanyCardSkeleton key={i} />
            ))}
          </Grid>
        ) : data && data.items.length > 0 ? (
          <>
            <AnimatePresence mode="wait">
              <Grid
                as={motion.div}
                key={directoryHref(state)}
                variants={stagger(0.04)}
                initial="hidden"
                animate="show"
                $dim={isFetching}
              >
                {data.items.map((company) => (
                  <motion.div key={company.id} variants={fadeRise}>
                    <CompanyCard company={company} />
                  </motion.div>
                ))}
              </Grid>
            </AnimatePresence>
            {data.totalPages > 1 && (
              <PagerRow>
                <Pagination
                  current={state.page + 1}
                  pageSize={DIRECTORY_PAGE_SIZE}
                  total={total}
                  showSizeChanger={false}
                  onChange={(page) => go({ ...state, page: page - 1 }, true)}
                />
              </PagerRow>
            )}
          </>
        ) : (
          <Empty>
            <Building2 size={28} aria-hidden />
            <strong>{filtered ? "No companies match" : "No companies yet"}</strong>
            <Small>
              {filtered
                ? "Try a shorter name or another industry."
                : "Companies show up here once our team verifies them."}
            </Small>
            {filtered && <Button onClick={() => router.replace(ROUTES.COMPANIES)}>Clear search</Button>}
          </Empty>
        )}
      </Main>
    </Page>
  );
}

type SearchBarProps = {
  initial: DirectoryState;
  onSearch: (next: Pick<DirectoryState, "q" | "industryId" | "industryName">) => void;
};

/** Name is sent on Search / Enter; a picked industry applies at once (one click, no extra step). */
function SearchBar({ initial, onSearch }: SearchBarProps) {
  const [q, setQ] = useState(initial.q);
  const industry = initial.industryId
    ? { id: initial.industryId, name: initial.industryName ?? "Industry" }
    : undefined;

  return (
    <Bar
      as="form"
      role="search"
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        onSearch({ q: q.trim(), industryId: industry?.id, industryName: industry?.name });
      }}
    >
      <Field>
        <Search size={18} aria-hidden />
        <input
          aria-label="Company name"
          placeholder="Company name"
          value={q}
          maxLength={100}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
        />
      </Field>
      <Field as="div" $divided>
        <MasterPicker
          kind="industries"
          value={industry}
          onChange={(item) => onSearch({ q: q.trim(), industryId: item?.id, industryName: item?.name })}
          placeholder="Any industry"
          ariaLabel="Industry"
          variant="borderless"
          size="large"
          prefix={<Factory size={18} aria-hidden />}
          className="ks-industry"
        />
      </Field>
      <Button type="primary" size="large" htmlType="submit">
        Search
      </Button>
    </Bar>
  );
}

const Page = styled.div`
  overflow: clip;
`;

const Top = styled.section`
  position: relative;
  border-bottom: 1px solid var(--line);
  padding: ${p(28)} 0 ${p(24)};

  @media (max-width: 767px) {
    padding: ${p(20)} 0 ${p(16)};
  }
`;

const Intro = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${p(4)};
  margin-bottom: ${p(16)};

  h1 {
    margin: 0;
    font-size: ${p(24)};
    line-height: ${p(32)};
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  @media (max-width: 767px) {
    h1 {
      font-size: ${p(20)};
      line-height: ${p(28)};
    }
  }
`;

/* Same bar as the job search: name gets the most room, industry a fixed share, button its own width. */
const Bar = styled(Glass)`
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) auto;
  align-items: center;
  gap: ${p(8)};
  padding: ${p(8)};
  transition: border-color var(--motion-fast) var(--motion-ease);

  && > .ant-btn {
    height: ${p(48)};
    padding: 0 ${p(24)};
    border-radius: ${p(12)};
  }
  &:focus-within {
    border-color: var(--line2);
  }

  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
`;

const Field = styled.label<{ $divided?: boolean }>`
  min-width: 0;
  height: ${p(48)};
  display: flex;
  align-items: center;
  gap: ${p(10)};
  padding: 0 ${p(12)};
  color: var(--faint);
  border-left: ${({ $divided }) => ($divided ? "1px solid var(--line)" : "0")};

  @media (max-width: 640px) {
    border-left: 0;
    border-top: ${({ $divided }) => ($divided ? "1px solid var(--line)" : "0")};
  }

  /* Only our own name input (the industry Select has an input inside that must keep AntD's layout). */
  > input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: ${p(15)};
  }
  > input::placeholder {
    color: var(--faint);
  }

  /* Industry picker sits flush like the name input: no box, no focus ring of its own. */
  && .ks-industry {
    flex: 1;
    min-width: 0;
    height: 100%;
    margin-left: calc(-1 * ${p(12)});
    font-size: ${p(15)};
  }
  && .ks-industry,
  && .ks-industry:hover,
  && .ks-industry.ant-select-focused {
    border-color: transparent;
    box-shadow: none;
    outline: none;
    background: transparent;
  }
  && .ks-industry .ant-select-prefix {
    color: var(--faint);
    margin-right: ${p(4)};
  }
  && .ks-industry .ant-select-placeholder {
    color: var(--faint);
  }
`;

const Main = styled(Wrap)`
  display: flex;
  flex-direction: column;
  gap: ${p(16)};
  padding-top: ${p(24)};
  padding-bottom: ${p(56)};
`;

const Head = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${p(2)};
`;

const H2 = styled.h2`
  margin: 0;
  font-size: ${p(20)};
  line-height: ${p(28)};
  font-weight: 600;
`;

const Grid = styled.div<{ $dim?: boolean }>`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${p(16)};
  opacity: ${({ $dim }) => ($dim ? 0.6 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);

  @media (max-width: 1023px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${p(12)};
  }
`;

const PagerRow = styled.div`
  display: flex;
  justify-content: center;
  padding-top: ${p(8)};
`;

const Empty = styled(Card)`
  padding: ${p(48)} ${p(24)};
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${p(10)};
  text-align: center;

  > svg {
    color: var(--faint);
  }
  strong {
    font-size: ${p(16)};
  }
  .ant-btn {
    margin-top: ${p(8)};
  }
`;
