"use client";

import { InputNumber, Select } from "antd";
import styled from "styled-components";
import { Cap } from "@/components/ui/PublicParts";
import { MasterPicker, useMasterItemsQuery } from "@/features/masterdata";
import { formatCount } from "@/lib/format";
import { p } from "@/styles/scale";
import { useJobFacetsQuery } from "../../api/jobApi";
import type { JobType, WorkMode } from "../../types/job.types";
import { JOB_TYPE_LABEL, WORK_MODE_LABEL } from "../../utils/jobLabels";
import { SALARY_OPTIONS, hasFilters, toFacetParams, type SearchState } from "../../utils/searchUrl";

// Left filter panel (template JobSearch). The backend takes ONE work mode / job type, so these are radio groups
// (the template's checkboxes would promise "Hybrid OR Onsite", which the API can't answer).
// Live-job counts beside the options come from GET /jobs/facets (see toFacetParams); the last counts stay while
// new ones load, so nothing flickers.

type SearchFiltersProps = {
  state: SearchState;
  onChange: (change: Partial<SearchState>) => void;
  onClear: () => void;
  /** Sidebar and mobile drawer both render the panel: ids and radio names must not clash. */
  idPrefix: string;
};

function Options<T extends string | number>({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  value: T | undefined;
  options: { value: T | undefined; label: string; count?: number }[];
  onChange: (value: T | undefined) => void;
}) {
  return (
    <Group>
      <Cap as="legend">{legend}</Cap>
      <Choices>
        {options.map((o) => (
          <Choice key={String(o.value ?? "any")} $empty={o.count === 0}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
            {o.count !== undefined && <Count>{formatCount(o.count)}</Count>}
          </Choice>
        ))}
      </Choices>
    </Group>
  );
}

const ANY = { value: undefined, label: "Any" };

export default function SearchFilters({ state, onChange, onClear, idPrefix }: SearchFiltersProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  // Category list is short: load it whole for the dropdown and the active-filter chip.
  const categories = useMasterItemsQuery({ kind: "categories" });
  const modeCounts = useJobFacetsQuery(toFacetParams(state, "workMode")).data?.workModes;
  const typeCounts = useJobFacetsQuery(toFacetParams(state, "jobType")).data?.jobTypes;
  const categoryFacets = useJobFacetsQuery(toFacetParams(state, "categoryId")).data?.categories;
  // Facet lists leave out zero counts; once they've loaded, a missing category means 0.
  const categoryCount = (id: string) =>
    categoryFacets ? (categoryFacets.find((c) => c.id === id)?.count ?? 0) : undefined;

  return (
    <Panel aria-label="Filters">
      <Head>
        <span>Filters</span>
        {hasFilters(state) && (
          <ClearLink type="button" onClick={onClear}>
            Clear all
          </ClearLink>
        )}
      </Head>

      <Options<WorkMode>
        name={id("mode")}
        legend="Work mode"
        value={state.workMode}
        options={[
          ANY,
          ...(Object.keys(WORK_MODE_LABEL) as WorkMode[]).map((v) => ({
            value: v,
            label: WORK_MODE_LABEL[v],
            count: modeCounts && (modeCounts[v] ?? 0),
          })),
        ]}
        onChange={(workMode) => onChange({ workMode, ...(workMode === "REMOTE" ? { cityId: undefined } : {}) })}
      />
      <Options<JobType>
        name={id("type")}
        legend="Job type"
        value={state.jobType}
        options={[
          ANY,
          ...(Object.keys(JOB_TYPE_LABEL) as JobType[]).map((v) => ({
            value: v,
            label: JOB_TYPE_LABEL[v],
            count: typeCounts && (typeCounts[v] ?? 0),
          })),
        ]}
        onChange={(jobType) => onChange({ jobType })}
      />
      <Options<number>
        name={id("salary")}
        legend="Minimum salary"
        value={state.salaryLpa}
        options={[ANY, ...SALARY_OPTIONS.map((v) => ({ value: v, label: `₹${v} LPA+` }))]}
        onChange={(salaryLpa) => onChange({ salaryLpa })}
      />

      <Group>
        <Cap as="label" htmlFor={id("exp")}>
          Your experience (years)
        </Cap>
        <InputNumber
          id={id("exp")}
          min={0}
          max={50}
          precision={0}
          placeholder="e.g. 3 (0 = fresher)"
          value={state.experience ?? null}
          onChange={(v) => onChange({ experience: typeof v === "number" ? v : undefined })}
        />
      </Group>

      <Group>
        <Cap as="label" htmlFor={id("category")}>
          Category
        </Cap>
        <Select
          id={id("category")}
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="All categories"
          loading={categories.isLoading}
          value={state.categoryId}
          options={(categories.data ?? []).map((c) => {
            const n = categoryCount(c.id);
            return { value: c.id, label: n === undefined ? c.name : `${c.name} (${formatCount(n)})` };
          })}
          onChange={(categoryId?: string) => onChange({ categoryId })}
        />
      </Group>

      <Group>
        <Cap as="label" htmlFor={id("skill")}>
          Skill
        </Cap>
        <MasterPicker
          id={id("skill")}
          kind="skills"
          placeholder="Any skill"
          value={state.skillId ? { id: state.skillId, name: state.skillName ?? "Selected skill" } : undefined}
          onChange={(skill) => onChange({ skillId: skill?.id, skillName: skill?.name })}
        />
      </Group>
    </Panel>
  );
}

const Panel = styled.aside`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: ${p(16)};
  padding: 0 ${p(16)} ${p(4)};
`;

const Head = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: ${p(48)};
  font-weight: 600;
`;

const ClearLink = styled.button`
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
  font-size: ${p(13)};
  font-weight: 600;
  color: var(--av);
`;

const Group = styled.fieldset`
  margin: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(8)};
  padding: ${p(14)} 0;
  border: 0;
  border-top: 1px solid var(--line);

  legend {
    float: left;
    width: 100%;
    padding: 0;
    margin-bottom: ${p(2)};
  }
  .ant-select,
  .ant-input-number {
    width: 100%;
  }
`;

const Choices = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${p(2)};
`;

/* Template radio rows (user: keep the style), just tighter. No jobs behind an option → faint, still pickable. */
const Choice = styled.label<{ $empty?: boolean }>`
  color: ${({ $empty }) => ($empty ? "var(--faint)" : "inherit")};
  display: flex;
  align-items: center;
  gap: ${p(10)};
  min-height: ${p(28)};
  font-size: ${p(14)};
  cursor: pointer;

  input {
    width: ${p(16)};
    height: ${p(16)};
    margin: 0;
    accent-color: var(--brand-purple400);
    cursor: pointer;
  }
`;

const Count = styled.span`
  margin-left: auto;
  font-size: ${p(12)};
  font-variant-numeric: tabular-nums;
  color: var(--faint);
`;
