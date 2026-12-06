"use client";

import { useState } from "react";
import { Button } from "antd";
import { MapPin, Search } from "lucide-react";
import styled from "styled-components";
import { Glass } from "@/components/ui/PublicParts";
import { MasterPicker } from "@/features/masterdata";
import type { NamedRef } from "@/types";
import type { SearchState } from "../utils/searchUrl";
import { p } from "@/styles/scale";

// Keyword + city box (templates Main hero, JobSearch top). "Remote" sits in the city list because people think
// "where?" → "from home"; picking it sets workMode=REMOTE instead of a city.

const REMOTE: NamedRef = { id: "REMOTE", name: "Remote (work from home)" };

type JobSearchBarProps = {
  initial?: Pick<SearchState, "q" | "cityId" | "cityName" | "workMode">;
  onSearch: (next: Pick<SearchState, "q" | "cityId" | "cityName" | "workMode">) => void;
  /** Home hero: slightly roomier. */
  hero?: boolean;
};

function initialPlace(initial: JobSearchBarProps["initial"]): NamedRef | undefined {
  if (initial?.cityId) return { id: initial.cityId, name: initial.cityName ?? "Selected city" };
  return initial?.workMode === "REMOTE" ? REMOTE : undefined;
}

export default function JobSearchBar({ initial, onSearch, hero }: JobSearchBarProps) {
  const [q, setQ] = useState(() => initial?.q ?? "");
  const [place, setPlace] = useState<NamedRef | undefined>(() => initialPlace(initial));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const remote = place?.id === REMOTE.id;
    onSearch({
      q: q.trim(),
      cityId: remote ? undefined : place?.id,
      cityName: remote ? undefined : place?.name,
      // Only touch workMode when the box says Remote, or when it used to (so clearing it drops the filter).
      workMode: remote ? "REMOTE" : initial?.workMode === "REMOTE" ? undefined : initial?.workMode,
    });
  };

  return (
    <Bar as="form" role="search" onSubmit={submit} $hero={hero}>
      <Field>
        <Search size={18} aria-hidden />
        <input
          aria-label="Job title, skill or keyword"
          placeholder="Job title, skill or keyword"
          value={q}
          maxLength={100}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
        />
      </Field>
      <Field as="div" $divided>
        <MasterPicker
          kind="cities"
          value={place}
          onChange={setPlace}
          placeholder="City or Remote"
          ariaLabel="City"
          variant="borderless"
          size="large"
          prefix={<MapPin size={18} aria-hidden />}
          extraOptions={[REMOTE]}
          className="ks-city"
        />
      </Field>
      <Button type="primary" size="large" htmlType="submit">
        Search jobs
      </Button>
    </Bar>
  );
}

/* Grid, not flex-wrap: keyword gets the most room, city a fixed share, button its own width. Stacks on phones. */
const Bar = styled(Glass)<{ $hero?: boolean }>`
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
  /* One focus ring for the whole bar: the fields inside have none of their own. */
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

  /* Only our own keyword input (the city Select has an input inside that must keep AntD's layout). */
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

  /* City picker sits flush like the keyword input: no box, no focus ring of its own. */
  && .ks-city {
    flex: 1;
    min-width: 0;
    height: 100%;
    margin-left: ${p(-12)};
    font-size: ${p(15)};
  }
  && .ks-city,
  && .ks-city:hover,
  && .ks-city.ant-select-focused {
    border-color: transparent;
    box-shadow: none;
    outline: none;
    background: transparent;
  }
  && .ks-city .ant-select-prefix {
    color: var(--faint);
    margin-right: ${p(4)};
  }
  && .ks-city .ant-select-placeholder {
    color: var(--faint);
  }
`;
