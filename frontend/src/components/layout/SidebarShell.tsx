"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Drawer, Tooltip } from "antd";
import { Menu } from "lucide-react";
import styled from "styled-components";
import { dvh, s } from "@/styles/scale";
import BrandMark from "@/components/ui/BrandMark";
import ThemeToggle from "@/components/ui/ThemeToggle";
import type { NavItem } from "@/config/navigation";
import TopBar from "./TopBar";
import UserButton from "./UserButton";
import type { CurrentUser } from "@/types";

// Employer + admin shell (templates 03-company/EmployerDashboard, 11-admin/AdminDashboard):
// sidebar with logo + nav, and a desktop TopBar (breadcrumb, theme, bell, account top-right — user 2026-12-06).
// Below 1024px: mobile bar (menu, logo, theme, account) + the same sidebar in a drawer.

type SidebarShellProps = {
  /** Accessible name of the nav ("Employer", "Admin"). */
  label: string;
  items: NavItem[];
  user: CurrentUser;
  children: React.ReactNode;
};

const COLLAPSED_KEY = "kaamsathi.sidebarCollapsed";

// Safe to read during the first render: RoleGuard shows a skeleton on the server, so this shell
// only ever renders in the browser (no hydration mismatch).
function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export default function SidebarShell({ label, items, user, children }: SidebarShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const visible = items.filter((item) => !item.roles || item.roles.includes(user.role));
  const closeDrawer = () => setDrawerOpen(false);

  const toggleCollapsed = () => {
    setCollapsed((was) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, was ? "0" : "1");
      } catch {
        // Private mode / blocked storage: the choice just isn't remembered.
      }
      return !was;
    });
  };

  return (
    <Layout>
      <Aside $collapsed={collapsed}>
        <SidebarBody
          label={label}
          items={visible}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onNavigate={closeDrawer}
        />
      </Aside>

      <MobileBar>
        <Button type="text" aria-label="Open menu" icon={<Menu size={20} />} onClick={() => setDrawerOpen(true)} />
        <Link href={visible[0].href} aria-label="Dashboard">
          <BrandMark />
        </Link>
        <MobileEnd>
          <ThemeToggle />
          <UserButton user={user} compact />
        </MobileEnd>
      </MobileBar>
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        size={280}
        closable={false}
        styles={{ body: { padding: 0, background: "var(--sunken)" } }}
      >
        <SidebarBody label={label} items={visible} collapsed={false} onNavigate={closeDrawer} />
      </Drawer>

      <Column>
        <TopBar area={label} items={visible} user={user} />
        <Main>{children}</Main>
      </Column>
    </Layout>
  );
}

type SidebarBodyProps = {
  label: string;
  items: NavItem[];
  /** Icons only; names show as tooltips. */
  collapsed: boolean;
  /** Desktop only (the mobile drawer is always full width). */
  onToggleCollapsed?: () => void;
  onNavigate: () => void;
};

function SidebarBody({ label, items, collapsed, onToggleCollapsed, onNavigate }: SidebarBodyProps) {
  const pathname = usePathname();
  const home = items[0].href;
  // Home matches exactly; other links also stay active on their sub-pages (/employer/jobs/123).
  const isActive = (href: string) => (href === home ? pathname === href : pathname.startsWith(href));
  // Tooltips only matter when the names are hidden.
  const tip = (title: string) => (collapsed ? title : undefined);

  // Smooth collapse (Audit pattern): everything stays rendered and paddings never change, so icons stay put while
  // only the width animates; text fades out and the aside clips it.
  return (
    <SideInner data-collapsed={collapsed}>
      <Header>
        <Link href={home} aria-label="Dashboard" onClick={onNavigate}>
          <BrandMark size="sm" nameHidden={collapsed} />
        </Link>
      </Header>

      <Nav aria-label={label}>
        {items.map(({ label: text, href, icon: Icon, count }) => {
          const active = isActive(href);
          const waiting = count ? `${text}, ${count} waiting` : undefined;
          return (
            <Tooltip key={href} title={tip(waiting ?? text)} placement="right">
              <NavLink
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={waiting}
                $active={active}
                $collapsed={collapsed}
                onClick={onNavigate}
              >
                <Icon size={18} aria-hidden />
                <NavText>{text}</NavText>
                {!!count && (
                  <>
                    <Count aria-hidden>{count > 99 ? "99+" : count}</Count>
                    <CountDot aria-hidden />
                  </>
                )}
              </NavLink>
            </Tooltip>
          );
        })}
      </Nav>

      {/* Collapse control at the foot, icon only (user 2026-12-06, like the Audit app): right edge when open,
          slides to the rail's centre; the icon turns over as the sidebar closes. */}
      {onToggleCollapsed && (
        <Footer>
          <Tooltip title={tip(collapsed ? "Expand sidebar" : "Collapse sidebar")} placement="right">
            <ToggleButton
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              onClick={onToggleCollapsed}
            >
              <PanelIcon />
            </ToggleButton>
          </Tooltip>
        </Footer>
      )}
    </SideInner>
  );
}

/** Audit app's collapse icon: soft line-drawn square with a solid side pane. Colour = the button's (currentColor). */
function PanelIcon() {
  return (
    <svg viewBox="0 0 24 24" width={26} height={26} fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5.5" stroke="currentColor" strokeWidth={1.6} />
      <rect x="13.75" y="5.75" width="4.5" height="12.5" rx="2" fill="currentColor" />
    </svg>
  );
}

// Width move of the whole page: a little longer than small UI motion, soft ease-in-out, so the content beside the
// sidebar glides instead of lurching (same curve as the Audit app).
const SIDEBAR_MOTION = "320ms cubic-bezier(0.45, 0, 0.25, 1)";
const RAIL = s(72);
const RAIL_PADDING = s(12);
/** Inner width of the rail: icons, logo and toggle are centred in it with fixed paddings. */
const RAIL_INNER = `(${RAIL} - 2 * ${RAIL_PADDING})`;
/** Hides text in the rail (still read by screen readers; tooltips show it to sighted users). */
const inRail = (css: string) => `[data-collapsed="true"] & { ${css} }`;

const Layout = styled.div`
  min-height: ${dvh(100)};
  display: flex;
  background: var(--bg);

  @media (max-width: 1023px) {
    flex-direction: column;
  }
`;

const Aside = styled.aside<{ $collapsed: boolean }>`
  /* Template says 248px; narrowed to 216px at the user's request. Collapsed = icon rail. */
  flex: none;
  width: ${({ $collapsed }) => ($collapsed ? RAIL : s(216))};
  transition: width ${SIDEBAR_MOTION};
  position: sticky;
  top: 0;
  height: ${dvh(100)};
  overflow-x: hidden;
  overflow-y: auto;
  border-right: 1px solid var(--line);
  background: var(--sunken);

  @media (max-width: 1023px) {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const SideInner = styled.div`
  min-height: 100%;
  padding: ${s(20)} ${RAIL_PADDING};
  display: flex;
  flex-direction: column;
  gap: ${s(20)};
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  height: ${s(44)};
  margin-bottom: ${s(8)};

  /* Fixed padding that centres the 32px logo box in the rail; open, it lines up with the nav icons. */
  a {
    padding-left: calc((${RAIL_INNER} - 32px) / 2);
  }
`;

const Footer = styled.div`
  margin-top: auto;
  display: flex;
  justify-content: flex-end;
  padding-top: ${s(8)};
  border-top: 1px solid var(--line);
`;

// Held at the right edge so it glides with the width; in the rail a transform (never a margin: it would snap)
// moves it to the centre, and the icon turns over (pane swaps sides) on the same curve.
const ToggleButton = styled.button`
  width: ${s(36)};
  height: ${s(36)};
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: ${s(10)};
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition:
    background var(--motion-fast) var(--motion-ease),
    color var(--motion-fast) var(--motion-ease),
    transform ${SIDEBAR_MOTION};

  svg {
    transition: transform ${SIDEBAR_MOTION};
  }

  ${inRail(`transform: translateX(calc((${s(36)} - ${RAIL_INNER}) / 2));`)}

  [data-collapsed="true"] & svg {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    svg {
      transition: none;
    }
  }

  &:hover {
    background: var(--glass2);
    color: var(--ink);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: ${s(4)};
`;

const NavLink = styled(Link)<{ $active: boolean; $collapsed: boolean }>`
  && {
    display: flex;
    align-items: center;
    gap: ${s(12)};
    height: ${s(44)};
    /* Fixed: centres the 18px icon in the rail, so it never moves while the width animates. */
    padding: 0 calc((${RAIL_INNER} - 18px) / 2);
    border-radius: ${s(12)};
    font-size: ${s(14)};
    font-weight: 600;
    text-decoration: none;
    position: relative;
    isolation: isolate;
    color: ${({ $active }) => ($active ? "var(--ink)" : "var(--muted)")};
    font-weight: ${({ $active }) => ($active ? 700 : 600)};
    transition: color var(--motion-fast) var(--motion-ease);
  }

  /* Two layers, because gradients can't transition (opacity can) and the edge bar must sit ON TOP
     of the gradient (an inset shadow on the link itself gets covered by it).
     ::before = gradient (hover 0.5 preview, selected full); ::after = pink edge bar. */
  &&::before,
  &&::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }

  &&::before {
    z-index: -1;
    background: var(--nav-active);
    opacity: ${({ $active }) => ($active ? 1 : 0)};
    transition:
      opacity var(--motion-base) var(--motion-ease),
      filter var(--motion-base) var(--motion-ease);
  }

  &&::after {
    /* 0px when idle (not "none") so the bar grows in instead of popping. */
    box-shadow: inset ${({ $active }) => ($active ? 3 : 0)}px 0 0 var(--nav-active-bar);
    transition: box-shadow var(--motion-fast) var(--motion-ease);
  }

  svg {
    flex: none;
    color: ${({ $active }) => ($active ? "var(--nav-active-bar)" : "currentColor")};
    transition:
      transform var(--motion-fast) var(--motion-ease),
      color var(--motion-fast) var(--motion-ease);
  }

  &&:hover {
    color: var(--ink);
  }

  &&:hover::before {
    opacity: ${({ $active }) => ($active ? 1 : 0.5)};
    /* Selected item is already at full strength: deepen it a little on hover. */
    filter: ${({ $active }) => ($active ? "saturate(1.4)" : "none")};
  }

  /* Hover shows a thinner bar than the selected item, so "selected" always reads stronger. */
  &&:hover::after {
    box-shadow: inset ${({ $active }) => ($active ? 4 : 2)}px 0 0 var(--nav-active-bar);
  }

  &:hover svg {
    transform: ${({ $collapsed }) => ($collapsed ? "scale(1.08)" : "translateX(2px)")};
  }

  &&:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover svg {
      transform: none;
    }
  }
`;

/* Template nav badge: soft pink pill at the end of the link. */
const Count = styled.span`
  margin-left: auto;
  min-width: ${s(20)};
  height: ${s(20)};
  padding: 0 ${s(6)};
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: ${s(12)};
  line-height: 1;
  font-weight: 700;
  color: var(--ink);
  background: var(--pinkt);
  transition: opacity var(--motion-fast) var(--motion-ease);

  ${inRail("opacity: 0;")}
`;

/* Collapsed rail: no room for a number, so a dot on the icon's corner says "something is waiting". */
const CountDot = styled.span`
  position: absolute;
  top: ${s(9)};
  /* Icon's top-right corner (the icon sits at the fixed link padding). */
  left: calc((${RAIL_INNER} - 18px) / 2 + 14px);
  width: ${s(8)};
  height: ${s(8)};
  border-radius: 999px;
  background: var(--nav-active-bar);
  box-shadow: 0 0 0 2px var(--sunken);
  opacity: 0;
  transition: opacity var(--motion-fast) var(--motion-ease);

  ${inRail("opacity: 1;")}
`;

/* Fades in the rail; the aside's overflow clips it while the width animates. */
const NavText = styled.span`
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  transition: opacity var(--motion-fast) var(--motion-ease);

  ${inRail("opacity: 0;")}
`;

const MobileBar = styled.header`
  display: none;

  @media (max-width: 1023px) {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${s(12)};
    height: ${s(60)};
    padding: 0 ${s(16)};
    border-bottom: 1px solid var(--line);
    background: var(--glass);
    backdrop-filter: blur(${s(14)});
  }
`;

const MobileEnd = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(8)};
`;

/* TopBar + page: the bar stays on top while the page scrolls. */
const Column = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`;

const Main = styled.main`
  position: relative;
  flex: 1;
  min-width: 0;
  padding: ${s(16)} ${s(28)} ${s(16)};
  display: flex;
  flex-direction: column;
  gap: ${s(12)};

  @media (max-width: 1023px) {
    padding: ${s(16)} ${s(16)} ${s(32)};
  }
`;
