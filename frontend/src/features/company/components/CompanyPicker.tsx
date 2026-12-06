"use client";

import { useState } from "react";
import { Select } from "antd";
import { Building2 } from "lucide-react";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { s } from "@/styles/scale";
import { useAdminCompaniesQuery } from "../api/companyApi";

// Toolbar filter "which company": types to search all companies on the server (name contains), so it works with
// thousands of them. The label comes in with the value (from the URL), so a reload never shows a bare id.

export type CompanyOption = { id: string; name: string };

type CompanyPickerProps = {
  value: CompanyOption | null;
  onChange: (company: CompanyOption | null) => void;
  width?: number;
};

const SUGGESTIONS = 10;

export default function CompanyPicker({ value, onChange, width = 220 }: CompanyPickerProps) {
  const [text, setText] = useState("");
  const q = useDebouncedValue(text.trim(), 250);
  const [open, setOpen] = useState(false);
  // Only asks the server while the list is open: the closed filter costs nothing.
  const { data, isFetching } = useAdminCompaniesQuery(
    { q: q || undefined, page: 0, size: SUGGESTIONS },
    { skip: !open },
  );

  const options = (data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));
  // Keep the chosen company in the list even when the search hides it, so AntD can show its name.
  if (value && !options.some((o) => o.value === value.id)) options.unshift({ value: value.id, label: value.name });

  return (
    <Select
      showSearch
      allowClear
      labelInValue
      aria-label="Company"
      placeholder="All companies"
      prefix={<Building2 size={14} aria-hidden />}
      style={{ width: s(width) }}
      filterOption={false}
      loading={isFetching}
      notFoundContent={isFetching ? "Searching…" : q ? "No company matches" : "No companies yet"}
      options={options}
      value={value ? { value: value.id, label: value.name } : undefined}
      searchValue={text}
      onSearch={setText}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setText("");
      }}
      onChange={(picked) => onChange(picked ? { id: picked.value, name: String(picked.label) } : null)}
    />
  );
}
