"use client";

import { useState } from "react";
import { App, Button } from "antd";
import { KeyRound, ShieldCheck } from "lucide-react";
import Panel from "@/components/ui/Panel";
import StatusBadge from "@/components/ui/StatusBadge";
import { parseApiError } from "@/lib/parseApiError";
import type { CurrentUser } from "@/types";
import { useForgotPasswordMutation } from "../../api/authApi";
import {
  BannerIcon,
  BannerLine,
  BannerTitle,
  RowSub,
  SettingsBanner,
  SettingsBody,
  SettingsRow,
  SettingsRows,
} from "./SettingsParts";

// Sign-in & security (template 02-users/StaffSettings--*). Password change = the normal reset link
// (POST /auth/forgot-password with my own email; link valid 30 min), so there's one password flow.

export default function SecuritySection({ user }: { user: CurrentUser }) {
  const { message } = App.useApp();
  const [sendLink, { isLoading }] = useForgotPasswordMutation();
  const [sent, setSent] = useState(false);

  const onSend = async () => {
    try {
      await sendLink({ email: user.email }).unwrap();
      setSent(true);
    } catch (err) {
      message.error(parseApiError(err, "Couldn't send the link. Try again."));
    }
  };

  return (
    <Panel title="Sign-in & security" subtitle="How you sign in and how your account is protected.">
      <SettingsBody>
        <SettingsBanner
          media={
            <BannerIcon aria-hidden>
              <ShieldCheck />
            </BannerIcon>
          }
        >
          <BannerTitle>
            <span title={user.email}>{user.email}</span>
            {user.status === "ACTIVE" && (
              <StatusBadge tone="ok" inline>
                ✓ Verified
              </StatusBadge>
            )}
          </BannerTitle>
          <BannerLine>You sign in with this email. It can&apos;t be changed.</BannerLine>
        </SettingsBanner>

        <SettingsRows>
          <SettingsRow
            label="Password"
            action={
              <Button icon={<KeyRound size={14} aria-hidden />} onClick={onSend} loading={isLoading}>
                {sent ? "Send again" : "Send reset link"}
              </Button>
            }
          >
            <RowSub role="status">
              {sent
                ? `Link sent to ${user.email}. Open it within 30 minutes to set a new password.`
                : "We'll email you a secure link to set a new password. It works for 30 minutes."}
            </RowSub>
          </SettingsRow>

          <SettingsRow label="Sign-in protection">
            <RowSub>After 5 wrong passwords, sign-in is paused for 15 minutes.</RowSub>
          </SettingsRow>
        </SettingsRows>
      </SettingsBody>
    </Panel>
  );
}
