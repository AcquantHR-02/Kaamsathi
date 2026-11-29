"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { App } from "antd";
import { ROUTES } from "@/config/constants";
import { getErrorCode, parseApiError } from "@/lib/parseApiError";
import { skipToken } from "@reduxjs/toolkit/query";
import { useAcceptInviteMutation, useInvitePreviewQuery, useLoginMutation } from "../api/authApi";
import { AUTH_ERROR } from "../types/auth.types";
import { completeSignIn } from "../utils/completeSignIn";

type AcceptFields = { fullName?: string; password: string; consent: boolean };

/**
 * `token` comes from the emailed link (7 days, single use). The preview (who / which company / email) also
 * tells us up front when the link is dead; if it fails for another reason the form still works.
 */
export function useAcceptInvite(token: string | null) {
  const router = useRouter();
  const { message } = App.useApp();
  const [acceptInvite] = useAcceptInviteMutation();
  const [login] = useLoginMutation();
  const { data: preview, isLoading: previewLoading, error: previewError } = useInvitePreviewQuery(token ?? skipToken);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const invalid = !token || refused || getErrorCode(previewError) === AUTH_ERROR.INVALID_LINK;

  const handleSubmit = async ({ fullName, password, consent }: AcceptFields) => {
    if (!token) return;
    setError(null);
    setBusy(true);
    let email: string;
    try {
      // Existing account (recruiter who left another company): no name, the password is their current one.
      email = (await acceptInvite({ token, fullName: fullName?.trim(), password, consent }).unwrap()).email;
    } catch (err) {
      setBusy(false);
      if (getErrorCode(err) === AUTH_ERROR.INVALID_LINK) setRefused(true);
      else setError(parseApiError(err, "Couldn't join. Try again."));
      return;
    }
    // The account is in the company now; signing in with the password just typed saves a trip to the login page.
    try {
      completeSignIn(await login({ email, password }).unwrap());
    } catch {
      message.success("You've joined. Sign in to continue.");
      router.push(ROUTES.LOGIN);
    }
  };

  return { handleSubmit, isLoading: busy, error, clearError: () => setError(null), invalid, preview, previewLoading };
}
