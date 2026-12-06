"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Drawer } from "antd";
import { ArrowUp, LayoutDashboard, Menu } from "lucide-react";
import styled, { css } from "styled-components";
import BrandMark from "@/components/ui/BrandMark";
import { pageColumn } from "@/components/ui/PublicParts";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { ROLE_HOME, ROUTES } from "@/config/constants";
import { useAuth } from "@/features/auth";
import { useScrolledPast } from "@/lib/useScrolledPast";
import PublicFooter from "./PublicFooter";
import UserButton from "./UserButton";
import { dvh, p } from "@/styles/scale";

// Public pages (template 05-job/Main.html header + footer): sticky glass bar, 1280px content.
// Signed out → Sign in / Create account; signed in → Dashboard + account menu. Below 768px the links sit in a drawer.
// "Companies" (template) is left out until there is a public company list (BACKEND_REQUESTS #26).

const LINKS = [
  { href: ROUTES.JOBS, label: "Find jobs" },
  { href: ROUTES.REGISTER_COMPANY, label: "For employers" },
] as const;

export default function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isReady } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolledPast(8);
  const farDown = useScrolledPast(900);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const links = LINKS.map(({ href, label }) => (
    <NavLink
      key={href}
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      onClick={() => setMenuOpen(false)}
    >
      {label}
    </NavLink>
  ));

  return (
    <Page>
      <Header data-scrolled={scrolled || undefined}>
        <Wrap $bar>
          <Link href={ROUTES.HOME} aria-label="Kaamsathi home">
            <BrandMark size="sm" />
          </Link>
          <Nav aria-label="Main">{links}</Nav>

          <End>
            <ThemeToggle />
            {/* Still checking the session: keep the space empty, never flash the wrong buttons. */}
            {!isReady ? null : user ? (
              <>
                <Button href={ROLE_HOME[user.role]} icon={<LayoutDashboard size={16} aria-hidden />} className="desk">
                  Dashboard
                </Button>
                <UserButton user={user} compact />
              </>
            ) : (
              <span className="desk">
                <Button type="text" href={ROUTES.LOGIN}>
                  Sign in
                </Button>
                <Button href={ROUTES.REGISTER}>Create account</Button>
              </span>
            )}
            <MenuButton
              type="text"
              aria-label="Open menu"
              icon={<Menu size={20} />}
              onClick={() => setMenuOpen(true)}
            />
          </End>
        </Wrap>
      </Header>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} placement="right" size={280} title="Menu">
        <DrawerNav aria-label="Main">
          {links}
          {user ? (
            <NavLink href={ROLE_HOME[user.role]}>Dashboard</NavLink>
          ) : (
            <>
              <NavLink href={ROUTES.LOGIN}>Sign in</NavLink>
              <NavLink href={ROUTES.REGISTER}>Create account</NavLink>
            </>
          )}
        </DrawerNav>
      </Drawer>

      <Main>{children}</Main>

      <PublicFooter />

      <ToTop
        type="button"
        aria-label="Back to top"
        data-show={farDown || undefined}
        tabIndex={farDown ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0 })}
      >
        <ArrowUp size={18} aria-hidden />
      </ToTop>
    </Page>
  );
}

/* clip, not hidden: page glows must not add scroll on either axis (CLAUDE.md design rule). */
const Page = styled.div`
  min-height: ${dvh(100)};
  display: flex;
  flex-direction: column;
  background: var(--bg);
  overflow: clip;
`;

const Wrap = styled.div<{ $bar?: boolean }>`
  ${pageColumn};

  ${({ $bar }) =>
    $bar &&
    css`
      height: ${p(64)};
      display: flex;
      align-items: center;
      gap: ${p(32)};
    `}
`;

const Header = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid transparent;
  background: var(--glass);
  backdrop-filter: blur(${p(14)});
  transition:
    border-color var(--motion-base) var(--motion-ease),
    box-shadow var(--motion-base) var(--motion-ease);

  /* Flat at the top of the page, lifted once content slides under it. */
  &[data-scrolled] {
    border-bottom-color: var(--line);
    box-shadow: 0 ${p(8)} ${p(24)} rgba(0, 0, 0, 0.12);
  }
`;

/* Appears after ~1 screen of scrolling; hidden (not removed) so it can fade, and out of the tab order then. */
const ToTop = styled.button`
  position: fixed;
  right: ${p(24)};
  bottom: ${p(24)};
  z-index: 30;
  width: ${p(44)};
  height: ${p(44)};
  display: grid;
  place-items: center;
  border-radius: 999px;
  border: 1px solid var(--line2);
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow);
  cursor: pointer;
  opacity: 0;
  transform: translateY(${p(12)});
  pointer-events: none;
  transition:
    opacity var(--motion-base) var(--motion-ease),
    transform var(--motion-base) var(--motion-ease),
    border-color var(--motion-fast) var(--motion-ease);

  &[data-show] {
    opacity: 1;
    transform: none;
    pointer-events: auto;
  }
  &:hover {
    border-color: var(--av);
  }
  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  @media (max-width: 767px) {
    /* Job page has a bottom action bar on phones. */
    bottom: ${p(88)};
    right: ${p(16)};
  }
`;

const Nav = styled.nav`
  display: flex;
  gap: ${p(24)};
  flex: 1;

  header & {
    @media (max-width: 767px) {
      display: none;
    }
  }
`;

const NavLink = styled(Link)`
  && {
    font-size: ${p(14)};
    line-height: ${p(20)};
    font-weight: 600;
    color: var(--muted);
    text-decoration: none;
    transition: color var(--motion-fast) var(--motion-ease);
  }

  &&:hover,
  &&[aria-current="page"] {
    color: var(--ink);
  }

  &&:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: ${p(4)};
    border-radius: ${p(4)};
  }
`;

const End = styled.div`
  display: flex;
  align-items: center;
  gap: ${p(8)};
  margin-left: auto;

  /* Template buttons: ${p(40)}, ${p(14)} text. */
  .ant-btn {
    height: ${p(40)};
    padding: 0 ${p(16)};
    border-radius: ${p(12)};
    font-size: ${p(14)};
    font-weight: 600;
  }

  .desk {
    display: inline-flex;
    gap: ${p(8)};
  }

  @media (max-width: 767px) {
    .desk {
      display: none;
    }
  }
`;

const MenuButton = styled(Button)`
  && {
    display: none;
    width: ${p(40)};
    padding: 0;
  }

  @media (max-width: 767px) {
    && {
      display: inline-flex;
    }
  }
`;

const DrawerNav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: ${p(20)};
`;

const Main = styled.main`
  flex: 1;
  position: relative;
`;
