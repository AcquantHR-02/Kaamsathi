"use client";

import { useRef, useState } from "react";
import { App, Button, Image, Input } from "antd";
import { Eye, ImageUp, Pencil, Trash2 } from "lucide-react";
import styled from "styled-components";
import Panel from "@/components/ui/Panel";
import StatusBadge, { type BadgeTone } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { initials } from "@/lib/initials";
import { parseApiError } from "@/lib/parseApiError";
import { userPhotoUrl } from "@/lib/userPhoto";
import { s } from "@/styles/scale";
import type { CurrentUser } from "@/types";
import { useChangePhotoMutation, useRemovePhotoMutation, useUpdateMeMutation } from "../../api/authApi";
import {
  BannerLine,
  BannerTitle,
  RowSub,
  SettingsBanner,
  SettingsBody,
  SettingsRow,
  SettingsRows,
} from "./SettingsParts";

// Profile card (template 02-users/StaffSettings--*): same content, laid out as an identity banner + settings rows
// (label · value · action) because the template's single crowded row read poorly (user 2026-12-06).

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const NAME_MAX = 100;

type ProfileSectionProps = {
  user: CurrentUser;
  roleLabel: string;
  /** Same colour as the role's badge elsewhere (admin Users table). */
  roleTone?: BadgeTone;
  /** Quiet line under the name ("Kaamsathi team"). */
  roleNote?: React.ReactNode;
};

export default function ProfileSection({ user, roleLabel, roleTone = "role", roleNote }: ProfileSectionProps) {
  const { message } = App.useApp();
  const fileInput = useRef<HTMLInputElement>(null);
  const [changePhoto, { isLoading: uploading }] = useChangePhotoMutation();
  const [removePhoto, { isLoading: removing }] = useRemovePhotoMutation();
  const [updateMe, { isLoading: saving }] = useUpdateMeMutation();
  const [draft, setDraft] = useState<string | null>(null); // null = not editing

  const name = user.fullName ?? "";
  const cleanDraft = draft?.trim() ?? "";
  const canSave = cleanDraft.length > 0 && cleanDraft.length <= NAME_MAX && cleanDraft !== name;

  const saveName = async () => {
    if (!canSave) return;
    try {
      await updateMe({ fullName: cleanDraft }).unwrap();
      setDraft(null);
      message.success("Name saved.");
    } catch (err) {
      message.error(parseApiError(err, "Couldn't save your name. Try again."));
    }
  };

  const onPickPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // picking the same file again must fire onChange again
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return void message.error("Choose a JPG, PNG or WebP image.");
    if (file.size > PHOTO_MAX_BYTES) return void message.error("That image is over 2 MB. Choose a smaller one.");
    try {
      await changePhoto(file).unwrap();
      message.success("Photo updated.");
    } catch (err) {
      message.error(parseApiError(err, "Couldn't upload the photo. Try again."));
    }
  };

  const onRemovePhoto = async () => {
    try {
      await removePhoto().unwrap();
      message.success("Photo removed.");
    } catch (err) {
      message.error(parseApiError(err, "Couldn't remove the photo. Try again."));
    }
  };

  const photo = userPhotoUrl(user);

  return (
    <Panel title="Profile" subtitle="How you appear to others on Kaamsathi.">
      <SettingsBody>
        <SettingsBanner
          media={
            photo ? (
              // Click → full-size preview (AntD Image, same viewer as payment screenshots).
              <Photo>
                <Image src={photo} alt="Your profile photo" preview={{ cover: <Eye size={18} aria-hidden /> }} />
              </Photo>
            ) : (
              <Photo aria-hidden>{initials(user.fullName ?? user.email)}</Photo>
            )
          }
        >
          <BannerTitle>
            <span>{name || "No name yet"}</span>
            <StatusBadge tone={roleTone} inline>
              {roleLabel}
            </StatusBadge>
          </BannerTitle>
          <BannerLine>{user.email}</BannerLine>
          {roleNote && <Note>{roleNote}</Note>}
        </SettingsBanner>

        <SettingsRows>
          <SettingsRow
            label="Full name"
            action={
              draft === null && (
                <Button icon={<Pencil size={14} aria-hidden />} aria-label="Edit name" onClick={() => setDraft(name)}>
                  Edit
                </Button>
              )
            }
          >
            {draft === null ? (
              name || <RowSub>No name yet</RowSub>
            ) : (
              <NameEdit
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveName();
                }}
              >
                <Input
                  autoFocus
                  aria-label="Full name"
                  value={draft}
                  maxLength={NAME_MAX}
                  placeholder="e.g. Priya Sharma"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setDraft(null)}
                  disabled={saving}
                />
                <Button type="primary" htmlType="submit" disabled={!canSave} loading={saving}>
                  Save
                </Button>
                <Button onClick={() => setDraft(null)} disabled={saving}>
                  Cancel
                </Button>
              </NameEdit>
            )}
          </SettingsRow>

          <SettingsRow
            label="Profile photo"
            action={
              <>
                <Button
                  icon={<ImageUp size={14} aria-hidden />}
                  onClick={() => fileInput.current?.click()}
                  loading={uploading}
                  disabled={removing}
                >
                  {photo ? "Change photo" : "Add photo"}
                </Button>
                {photo && (
                  <Button
                    type="text"
                    className="quiet"
                    icon={<Trash2 size={14} aria-hidden />}
                    onClick={onRemovePhoto}
                    loading={removing}
                    disabled={uploading}
                  >
                    Remove
                  </Button>
                )}
                <input ref={fileInput} type="file" accept={PHOTO_TYPES.join(",")} hidden onChange={onPickPhoto} />
              </>
            }
          >
            <RowSub>JPG, PNG or WebP, up to 2 MB. Everyone signed in to Kaamsathi can see your photo.</RowSub>
          </SettingsRow>

          <SettingsRow label="Member since">
            <Mono>{formatDate(user.createdAt)}</Mono>
          </SettingsRow>
        </SettingsRows>
      </SettingsBody>
    </Panel>
  );
}

const Photo = styled.span`
  flex: none;
  width: ${s(72)};
  height: ${s(72)};
  border-radius: 999px;
  overflow: hidden;
  display: grid;
  place-items: center;
  font-size: ${s(24)};
  font-weight: 700;
  color: var(--brand-on-logo);
  background: var(--brand-logo);
  /* Ring lifts the photo off the tinted banner. */
  box-shadow:
    0 0 0 3px var(--surface),
    0 0 0 4px var(--line);

  /* AntD Image wraps the img; fill the circle with it. */
  .ant-image,
  .ant-image-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .ant-image-cover {
    border-radius: 999px;
  }
`;

const Note = styled.span`
  font-size: ${s(13)};
  line-height: ${s(20)};
  color: var(--faint);
`;

const Mono = styled.span`
  font-family: var(--font-mono);
  font-size: ${s(13)};
  font-weight: 500;
`;

const NameEdit = styled.form`
  display: flex;
  gap: ${s(8)};
  max-width: ${s(440)};

  .ant-input,
  .ant-btn {
    height: ${s(36)};
    font-size: ${s(14)};
  }

  .ant-input {
    border-radius: ${s(10)};
  }

  .ant-btn {
    border-radius: ${s(10)};
    font-weight: 600;
  }
`;
