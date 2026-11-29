"use client";

import { useState } from "react";
import { App, Button, Form, Input } from "antd";
import { AnimatePresence, motion } from "motion/react";
import { Check, Info, Plus } from "lucide-react";
import styled from "styled-components";
import { getErrorCode, parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useAddMasterItemMutation, useAllMasterItemsQuery } from "../api/masterdataApi";
import { type MASTER_LISTS, sameName } from "../utils/lists";

type List = (typeof MASTER_LISTS)[number];
type Values = { name: string; state?: string };

const DUPLICATE = "Already in the list (capital letters don't count).";

type AddItemFormProps = { list: List; onDone: () => void };

/** "Add a skill" form (in the page's drawer). Stays open after adding so several items can go in a row;
 *  the name field is focused again. Cities also need a state (backend CityRequest), which the template omits. */
export default function AddItemForm({ list, onDone }: AddItemFormProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const { data } = useAllMasterItemsQuery(list.kind);
  const [add, { isLoading }] = useAddMasterItemMutation();
  const [added, setAdded] = useState<{ id: string; name: string }[]>([]);
  const isCity = list.kind === "cities";

  const name = Form.useWatch("name", form) ?? "";
  const state = Form.useWatch("state", form) ?? "";
  const canSubmit = name.trim() !== "" && (!isCity || state.trim() !== "");

  const submit = async ({ name, state }: Values) => {
    try {
      const item = await add({ kind: list.kind, name: name.trim(), ...(isCity && { state: state?.trim() }) }).unwrap();
      form.resetFields();
      form.getFieldInstance("name")?.focus();
      setAdded((prev) => [{ id: item.id, name: item.name }, ...prev]);
      message.success(`“${item.name}” added`);
    } catch (err) {
      const duplicate = getErrorCode(err) === "MASTERDATA_NAME_EXISTS";
      form.setFields([
        { name: "name", errors: [duplicate ? DUPLICATE : parseApiError(err, "Couldn't add it. Try again.")] },
      ]);
    }
  };

  return (
    <Card form={form} layout="vertical" requiredMark={false} onFinish={submit} aria-label={`Add a ${list.singular}`}>
      <Intro>
        <Info aria-hidden="true" />
        <span>
          It shows in every {list.singular} picker right away. Add as many as you like — press Enter after each.
        </span>
      </Intro>

      <Form.Item
        name="name"
        label="Name"
        extra="Must be unique — capital letters don't count."
        rules={[
          { required: true, whitespace: true, message: "Enter a name." },
          { max: 100, message: "Keep it under 100 characters." },
          {
            validator: (_, value?: string) =>
              value && data?.some((i) => sameName(i.name, value)) ? Promise.reject(DUPLICATE) : Promise.resolve(),
          },
        ]}
      >
        <Input autoFocus placeholder={`e.g. ${list.example}`} maxLength={100} />
      </Form.Item>

      {isCity && (
        <Form.Item
          name="state"
          label="State"
          rules={[
            { required: true, whitespace: true, message: "Enter the state." },
            { max: 100, message: "Keep it under 100 characters." },
          ]}
        >
          <Input placeholder="e.g. Maharashtra" maxLength={100} />
        </Form.Item>
      )}

      {added.length > 0 && (
        <Added aria-live="polite">
          <AddedTitle>Added just now · {added.length}</AddedTitle>
          <Chips>
            <AnimatePresence initial={false}>
              {added.map((item) => (
                <Chip
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.18 }}
                >
                  <Check aria-hidden="true" />
                  {item.name}
                </Chip>
              ))}
            </AnimatePresence>
          </Chips>
        </Added>
      )}

      <Footer>
        <Button onClick={onDone} disabled={isLoading}>
          Done
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={isLoading}
          disabled={!canSubmit}
          icon={<Plus size={16} aria-hidden="true" />}
        >
          Add {list.singular}
        </Button>
      </Footer>
    </Card>
  );
}

const Card = styled(Form<Values>)`
  && {
    display: flex;
    flex-direction: column;
    gap: ${s(18)};
    min-height: 100%;
  }

  && .ant-form-item {
    margin-bottom: 0;
  }

  && .ant-form-item-extra {
    margin-top: ${s(6)};
    font-size: ${s(12.5)};
    color: var(--muted);
  }
`;

const Intro = styled.div`
  display: flex;
  gap: ${s(10)};
  padding: ${s(12)} ${s(14)};
  border-radius: ${s(12)};
  background: var(--infot);
  border: 1px solid var(--infol);
  color: var(--ink);
  font-size: ${s(13)};
  line-height: ${s(20)};

  svg {
    flex: none;
    width: ${s(16)};
    height: ${s(16)};
    margin-top: ${s(2)};
    color: var(--ac);
  }
`;

const Added = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${s(10)};
  padding-top: ${s(16)};
  border-top: 1px dashed var(--line);
`;

const AddedTitle = styled.h3`
  margin: 0;
  font-size: ${s(12)};
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
`;

const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${s(8)};
  max-height: ${s(180)};
  overflow-y: auto;
`;

const Chip = styled(motion.span)`
  display: inline-flex;
  align-items: center;
  gap: ${s(6)};
  height: ${s(28)};
  padding: 0 ${s(12)};
  border-radius: 999px;
  background: var(--okt);
  border: 1px solid var(--okl);
  color: var(--ink);
  font-size: ${s(13)};

  svg {
    width: ${s(14)};
    height: ${s(14)};
    color: var(--ok);
  }
`;

/** Pinned to the drawer's bottom (margin-top: auto) so the actions never move while chips are added. */
const Footer = styled.div`
  margin-top: auto;
  display: flex;
  gap: ${s(10)};
  padding-top: ${s(16)};
  border-top: 1px solid var(--line);

  && .ant-btn {
    height: ${s(40)};
  }

  && .ant-btn-primary {
    flex: 1;
  }
`;
