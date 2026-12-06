"use client";

import { useState } from "react";
import { Select, type SelectProps } from "antd";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import type { NamedRef } from "@/types";
import { useMasterItemsQuery } from "../api/masterdataApi";
import type { MasterItem, MasterKind } from "../types/masterdata.types";

// Type-ahead picker over one master-data list (template 06-masterdata/MasterDataPickers): the server filters
// (lists can be long), the typed part of each name is bold, cities always show their state, hidden items never show.

type MasterPickerProps = {
  kind: MasterKind;
  /** Chosen item ({id, name}) or undefined. */
  value?: NamedRef;
  onChange: (item: NamedRef | undefined) => void;
  placeholder: string;
  /** Accessible name when there is no visible <label>. */
  ariaLabel?: string;
  id?: string;
  className?: string;
  size?: SelectProps["size"];
  variant?: SelectProps["variant"];
  prefix?: React.ReactNode;
  /** Fixed options shown first (e.g. "Remote" in the city box); their value is the returned id. */
  extraOptions?: NamedRef[];
};

/** "Pune, Maharashtra" for cities; plain name otherwise. */
export const masterLabel = (item: MasterItem) => (item.state ? `${item.name}, ${item.state}` : item.name);

/** Bold the first match of `needle` inside `text` (case-insensitive). */
function Highlight({ text, needle }: { text: string; needle: string }) {
  const at = needle ? text.toLowerCase().indexOf(needle.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <b>{text.slice(at, at + needle.length)}</b>
      {text.slice(at + needle.length)}
    </>
  );
}

export default function MasterPicker({
  kind,
  value,
  onChange,
  placeholder,
  ariaLabel,
  id,
  className,
  size,
  variant,
  prefix,
  extraOptions = [],
}: MasterPickerProps) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const needle = useDebouncedValue(text.trim(), 250);
  // Only asks the server while the list is open: a closed picker costs nothing.
  const { data, isFetching } = useMasterItemsQuery({ kind, q: needle }, { skip: !open });

  const items: NamedRef[] = [
    ...extraOptions.filter((o) => !needle || o.name.toLowerCase().includes(needle.toLowerCase())),
    ...(data ?? []).map((item) => ({ id: item.id, name: masterLabel(item) })),
  ];
  // Keep the chosen item in the list even when the search hides it, so AntD can show its name.
  if (value && !items.some((i) => i.id === value.id)) items.unshift(value);

  return (
    <Select<{ value: string; label: React.ReactNode }>
      id={id}
      aria-label={ariaLabel}
      className={className}
      size={size}
      variant={variant}
      prefix={prefix}
      showSearch
      allowClear
      labelInValue
      filterOption={false}
      placeholder={placeholder}
      loading={isFetching}
      notFoundContent={isFetching ? "Searching…" : "No match. New ones are added by our team."}
      options={items.map((i) => ({ value: i.id, label: <Highlight text={i.name} needle={needle} />, title: i.name }))}
      // Selected name as plain text (the option label is the highlighted one).
      value={value ? { value: value.id, label: value.name } : undefined}
      searchValue={text}
      onSearch={setText}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setText("");
      }}
      onChange={(picked?: { value: string }) => {
        setText("");
        onChange(picked ? items.find((i) => i.id === picked.value) : undefined);
      }}
      popupMatchSelectWidth={false}
    />
  );
}
