"use client";

import Link from "next/link";
import { Button, Checkbox, Form, Input, Skeleton } from "antd";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, LinkIcon, UserPlus } from "lucide-react";
import styled from "styled-components";
import { ROUTES } from "@/config/constants";
import { fadeRise } from "@/styles/motion";
import { useAcceptInvite } from "../hooks/useAcceptInvite";
import { CONSENT_RULES, FULL_NAME_RULES, LOGIN_PASSWORD_RULES, NEW_PASSWORD_RULES } from "../utils/validation";
import { AuthCard, CardFooter, CardHeader, CardTitle, FormWrap, IconBadge, Small, u } from "../styles/auth.styles";
import AuthNotice from "./AuthNotice";
import FormErrorAlert from "./FormErrorAlert";

// Template 01-auth/AcceptInvite.html. Banner, email and company name come from the invite preview; the template's
// inviter NAME is the inviter's email. On success the recruiter is signed in straight away, like the template's
// button that opens the employer dashboard. `existingAccount` (recruiter who left another company) → current
// password only, no name (not in the template; needed because one account moves between companies).

type AcceptFields = { fullName?: string; password: string; consent: boolean };

/** "TechNova Labs" → "TL". */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

export default function AcceptInviteForm({ token }: { token: string | null }) {
  const { handleSubmit, isLoading, error, clearError, invalid, preview, previewLoading } = useAcceptInvite(token);
  const company = preview?.companyName;
  const existing = preview?.existingAccount === true;

  return (
    <AuthCard>
      <AnimatePresence mode="wait" initial={false}>
        {invalid ? (
          <AuthNotice
            key="invalid"
            tone="warn"
            icon={<LinkIcon />}
            title="This invite link has expired"
            action={
              <Button type="primary" size="large" block href={ROUTES.LOGIN}>
                Go to sign in
              </Button>
            }
          >
            Invite links work once and for 7 days. Ask the company owner to send you a new invite.
          </AuthNotice>
        ) : (
          <Stack key="form" initial="hidden" animate="show" exit="hidden" variants={fadeRise}>
            {preview ? (
              <Banner>
                <Tile aria-hidden>{initials(preview.companyName)}</Tile>
                <div>
                  <Who>{preview.invitedBy ?? "Your company"} invited you to join</Who>
                  <CompanyName>
                    {preview.companyName} <Verified>✓ Verified</Verified>
                  </CompanyName>
                </div>
              </Banner>
            ) : previewLoading ? (
              // Same size as the banner, so the card doesn't jump when the preview arrives.
              <Banner aria-hidden>
                <Skeleton.Avatar active shape="square" size={56} />
                <Skeleton active title={false} paragraph={{ rows: 2 }} />
              </Banner>
            ) : (
              <IconBadge aria-hidden>
                <UserPlus />
              </IconBadge>
            )}
            <CardHeader>
              <CardTitle>Join as a recruiter</CardTitle>
              <Small>
                {existing
                  ? "You already have a Kaamsathi account. Enter your password to move it to this company."
                  : "Set a password to finish."}{" "}
                You&apos;ll be able to post jobs and manage applicants for {company ?? "your company"}.
              </Small>
            </CardHeader>

            <FormWrap>
              <Form<AcceptFields>
                name="invite"
                layout="vertical"
                requiredMark={false}
                initialValues={{ consent: false }}
                onFinish={handleSubmit}
                onValuesChange={clearError}
                disabled={isLoading}
              >
                {preview && (
                  // Not a form value: the account email comes from the invite. Also lets password managers
                  // save the new password under the right email.
                  <Form.Item label="Email" htmlFor="invite_email">
                    <ReadOnlyInput id="invite_email" value={preview.email} readOnly autoComplete="username" />
                  </Form.Item>
                )}

                {existing ? (
                  // Recruiter who left another company: same account, so they prove it with their current password.
                  <Form.Item label="Your current password" name="password" rules={LOGIN_PASSWORD_RULES}>
                    <Input.Password
                      placeholder="The password you sign in with"
                      autoComplete="current-password"
                      autoFocus
                      iconRender={(visible) => (visible ? <EyeOff size={18} /> : <Eye size={18} />)}
                    />
                  </Form.Item>
                ) : (
                  <>
                    <Form.Item label="Full name" name="fullName" rules={FULL_NAME_RULES}>
                      <Input placeholder="e.g. Neha Joshi" autoComplete="name" maxLength={100} autoFocus />
                    </Form.Item>

                    <Form.Item
                      label="Create password"
                      name="password"
                      rules={NEW_PASSWORD_RULES}
                      extra="8 to 72 characters."
                    >
                      <Input.Password
                        placeholder="At least 8 characters"
                        autoComplete="new-password"
                        iconRender={(visible) => (visible ? <EyeOff size={18} /> : <Eye size={18} />)}
                      />
                    </Form.Item>
                  </>
                )}

                <Form.Item name="consent" valuePropName="checked" rules={CONSENT_RULES}>
                  <Checkbox>
                    I agree to the <Link href={ROUTES.HOME}>Terms</Link> and{" "}
                    <Link href={ROUTES.HOME}>Privacy Policy</Link>, and consent to my data being processed under
                    India&apos;s DPDP Act.
                  </Checkbox>
                </Form.Item>

                <FormErrorAlert message={error} />

                <Button type="primary" htmlType="submit" size="large" block loading={isLoading}>
                  {isLoading ? "Joining" : company ? `Join ${company}` : "Join company"}
                </Button>
              </Form>
            </FormWrap>

            <CardFooter>This invite link works for 7 days and can be used once.</CardFooter>
          </Stack>
        )}
      </AnimatePresence>
    </AuthCard>
  );
}

const Stack = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: ${u(20)};
`;

/* Template: who invited you, to which company (sunken box, r16, 56px initials tile). */
const Banner = styled.div`
  display: flex;
  align-items: center;
  gap: ${u(16)};
  min-height: ${u(90)};
  padding: ${u(16)};
  border-radius: ${u(16)};
  background: var(--sunken);
  border: 1px solid var(--line);

  > div {
    min-width: 0;
    flex: 1;
  }

  .ant-skeleton-paragraph {
    margin: 0;
  }
`;

const Tile = styled.span`
  flex: none;
  width: ${u(56)};
  height: ${u(56)};
  border-radius: ${u(14)};
  display: grid;
  place-items: center;
  font-size: ${u(16)};
  font-weight: 700;
  color: var(--ink);
  background: var(--brand-icon-bg);
  border: 1px solid var(--line);
`;

const Who = styled.p`
  margin: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
`;

const CompanyName = styled.p`
  margin: 0;
  font-size: ${u(18)};
  line-height: ${u(26)};
  font-weight: 700;
  overflow-wrap: anywhere;
`;

const Verified = styled.span`
  font-size: ${u(12)};
  font-weight: 600;
  color: var(--ok);
  white-space: nowrap;
`;

const ReadOnlyInput = styled(Input)`
  && {
    color: var(--muted);
  }
`;
