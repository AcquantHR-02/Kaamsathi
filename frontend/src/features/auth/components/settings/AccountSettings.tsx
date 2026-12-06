"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LogOut, ShieldCheck, Trash2, UserRound } from "lucide-react";
import styled, { css } from "styled-components";
import PageHeader from "@/components/layout/PageHeader";
import Panel from "@/components/ui/Panel";
import type { BadgeTone } from "@/components/ui/StatusBadge";
import { s } from "@/styles/scale";
import { useAuth } from "../../hooks/useAuth";
import ProfileSection from "./ProfileSection";
import SecuritySection from "./SecuritySection";

// Account settings for every signed-in role (templates 02-users/StaffSettings--*). Role differences come in as
// props, so this feature never imports admin / company code. The template stacks the three cards; here the
// side menu switches them like tabs (one card at a time, so the page fits the screen; user's compact rule).

const SECTIONS = [
  { key: "profile", label: "Profile", icon: UserRound },
  { key: "security", label: "Sign-in & security", icon: ShieldCheck },
  { key: "delete", label: "Delete account", icon: Trash2 },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

type AccountSettingsProps = {
  roleLabel: string;
  /** Badge colour of the role (match the admin Users table). */
  roleTone?: BadgeTone;
  /** Quiet line under the name ("Kaamsathi team"). */
  roleNote?: React.ReactNode;
  /** Role-specific "Delete account" card. */
  deleteSection: { subtitle: React.ReactNode; content: React.ReactNode };
};

export default function AccountSettings({ roleLabel, roleTone, roleNote, deleteSection }: AccountSettingsProps) {
  const { user, logout } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const asked = params.get("section");
  const active: SectionKey = SECTIONS.some((x) => x.key === asked) ? (asked as SectionKey) : "profile";

  const open = (key: SectionKey) =>
    router.replace(key === "profile" ? pathname : `${pathname}?section=${key}`, { scroll: false });

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = SECTIONS[(SECTIONS.findIndex((x) => x.key === active) + step + SECTIONS.length) % SECTIONS.length];
    open(next.key);
    document.getElementById(`settings-tab-${next.key}`)?.focus();
  };

  if (!user) return null; // the (protected) layout shows the loading / sign-in state

  return (
    <>
      <PageHeader title="Account settings" subtitle="Your profile, sign-in and account." />

      <Layout>
        <Side>
          <Tabs role="tablist" aria-label="Settings sections" aria-orientation="vertical" onKeyDown={onKeyDown}>
            {SECTIONS.map(({ key, label, icon: Icon }) => (
              <Tab
                key={key}
                id={`settings-tab-${key}`}
                type="button"
                role="tab"
                aria-selected={active === key}
                aria-controls="settings-panel"
                tabIndex={active === key ? 0 : -1}
                onClick={() => open(key)}
              >
                <Icon size={16} aria-hidden />
                {label}
              </Tab>
            ))}
          </Tabs>
          <SignOut type="button" onClick={logout}>
            <LogOut size={16} aria-hidden />
            Sign out
          </SignOut>
        </Side>

        <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${active}`}>
          {active === "profile" && (
            <ProfileSection user={user} roleLabel={roleLabel} roleTone={roleTone} roleNote={roleNote} />
          )}
          {active === "security" && <SecuritySection user={user} />}
          {active === "delete" && (
            <Danger>
              <Panel title="Delete account" subtitle={deleteSection.subtitle}>
                {deleteSection.content}
              </Panel>
            </Danger>
          )}
        </div>
      </Layout>
    </>
  );
}

/* Card fills the space (grows when the sidebar collapses; user 2026-12-06). */
const Layout = styled.div`
  display: grid;
  grid-template-columns: ${s(220)} minmax(0, 1fr);
  gap: ${s(28)};
  align-items: start;

  @media (max-width: 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${s(16)};
  }
`;

const Side = styled.nav`
  display: flex;
  flex-direction: column;
  gap: ${s(16)};

  @media (max-width: 767px) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }
`;

const Tabs = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(4)};

  @media (max-width: 767px) {
    flex-direction: row;
    flex-wrap: wrap;
  }
`;

const navItem = css`
  display: flex;
  align-items: center;
  gap: ${s(10)};
  height: ${s(40)};
  padding: 0 ${s(12)};
  border: 0;
  border-radius: ${s(10)};
  background: transparent;
  font: inherit;
  font-size: ${s(14)};
  font-weight: 600;
  text-align: left;
  color: var(--muted);
  cursor: pointer;
  transition:
    background var(--motion-fast) var(--motion-ease),
    color var(--motion-fast) var(--motion-ease),
    box-shadow var(--motion-fast) var(--motion-ease);

  svg {
    flex: none;
  }

  &:hover {
    color: var(--ink);
    background: var(--glass2);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

/* Selected = the main sidebar's look (gradient + pink edge bar), so both menus read as one system. */
const Tab = styled.button`
  ${navItem}

  &[aria-selected="true"] {
    color: var(--ink);
    background: var(--nav-active);
    box-shadow: inset 3px 0 0 var(--nav-active-bar);
  }

  &[aria-selected="true"] svg {
    color: var(--nav-active-bar);
  }
`;

const SignOut = styled.button`
  ${navItem}
  position: relative;
  margin-top: ${s(8)};

  /* Divider above, inset like the items. */
  &::before {
    content: "";
    position: absolute;
    top: calc(-1 * ${s(12)});
    left: ${s(12)};
    right: ${s(12)};
    border-top: 1px solid var(--line);
  }

  &:hover {
    color: var(--bad);
    background: var(--badt);
  }

  @media (max-width: 767px) {
    margin-top: 0;

    &::before {
      display: none;
    }
  }
`;

/** Template: the delete card's title is red. */
const Danger = styled.div`
  h2 {
    color: var(--bad);
  }
`;
