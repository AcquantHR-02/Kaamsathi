"use client";

import Link from "next/link";
import { Button } from "antd";
import { ArrowRight, ShieldAlert, Trash2 } from "lucide-react";
import styled from "styled-components";
import { ROUTES } from "@/config/constants";
import {
  AccountSettings,
  BannerIcon,
  BannerLine,
  BannerTitle,
  RowSub,
  SettingsBanner,
  SettingsBody,
  SettingsRow,
  SettingsRows,
  useAuth,
} from "@/features/auth";
import { s } from "@/styles/scale";
import { useAdminsQuery } from "../api/adminApi";
import { USER_ROLE_TONE } from "../utils/userLabels";

// Admin variant of Account settings (templates 02-users/StaffSettings--admin, --main-admin).
// Backend: admins can't delete themselves (AccountService); the main admin can't be removed at all.

export default function AdminAccountSettings() {
  const { user } = useAuth();
  const { data: admins } = useAdminsQuery();
  const isMainAdmin = !!user && !!admins?.some((a) => a.id === user.id && a.mainAdmin);

  return (
    <AccountSettings
      roleLabel={isMainAdmin ? "Main admin" : "Admin"}
      roleTone={USER_ROLE_TONE.ADMIN}
      roleNote={isMainAdmin ? "Set in the server settings (ADMIN_EMAIL)" : "Kaamsathi team"}
      deleteSection={{
        subtitle: isMainAdmin
          ? "The main admin account comes from the server settings."
          : "Admin accounts are removed by the main admin.",
        content: (
          <SettingsBody>
            <SettingsBanner
              tone="danger"
              media={
                <BannerIcon $tone="danger" aria-hidden>
                  <ShieldAlert />
                </BannerIcon>
              }
            >
              <BannerTitle>
                <span>{isMainAdmin ? "Protected account" : "Removed by the main admin"}</span>
              </BannerTitle>
              <BannerLine>
                {isMainAdmin
                  ? "The main admin can't be deleted or suspended from the app."
                  : "Admins can't delete their own account. Ask the main admin to remove it."}
              </BannerLine>
            </SettingsBanner>

            <SettingsRows>
              <SettingsRow
                label="Delete my account"
                action={
                  <Button danger icon={<Trash2 size={14} aria-hidden />} disabled>
                    Delete my account
                  </Button>
                }
              >
                <RowSub>Removes your account and personal data for good.</RowSub>
              </SettingsRow>
              <SettingsRow
                label="Admins"
                action={
                  <AdminsLink href={`${ROUTES.ADMIN_HOME}/users?role=ADMIN`}>
                    See admins <ArrowRight size={16} aria-hidden />
                  </AdminsLink>
                }
              >
                <RowSub>Everyone who can manage Kaamsathi.</RowSub>
              </SettingsRow>
            </SettingsRows>
          </SettingsBody>
        ),
      }}
    />
  );
}

const AdminsLink = styled(Link)`
  && {
    display: inline-flex;
    align-items: center;
    gap: ${s(6)};
    font-size: ${s(14)};
    font-weight: 600;
    color: var(--ac);
  }
`;
