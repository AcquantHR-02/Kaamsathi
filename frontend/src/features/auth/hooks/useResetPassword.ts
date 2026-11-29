"use client";

import { useState } from "react";
import { skipToken } from "@reduxjs/toolkit/query";
import { getErrorCode, parseApiError } from "@/lib/parseApiError";
import { useResetPasswordMutation, useResetPreviewQuery } from "../api/authApi";
import { AUTH_ERROR } from "../types/auth.types";

export type ResetStage = "form" | "done" | "invalid";

/**
 * `token` comes from the emailed link. The preview (masked email) also tells us up front when the link is dead,
 * so the user isn't asked to type a new password first. Preview down for another reason → the form still works.
 */
export function useResetPassword(token: string | null) {
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const { data: preview, error: previewError } = useResetPreviewQuery(token ?? skipToken);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<"done" | "invalid" | null>(null);

  // Unknown, used and expired links share one code on purpose; all need a fresh link.
  const linkDead = !token || getErrorCode(previewError) === AUTH_ERROR.INVALID_LINK || submitted === "invalid";
  const stage: ResetStage = submitted === "done" ? "done" : linkDead ? "invalid" : "form";

  const handleSubmit = async ({ newPassword }: { newPassword: string }) => {
    if (!token) return;
    setError(null);
    try {
      await resetPassword({ token, newPassword }).unwrap();
      setSubmitted("done");
    } catch (err) {
      if (getErrorCode(err) === AUTH_ERROR.INVALID_LINK) setSubmitted("invalid");
      else setError(parseApiError(err, "Couldn't save the password. Try again."));
    }
  };

  return {
    handleSubmit,
    isLoading,
    error,
    clearError: () => setError(null),
    stage,
    maskedEmail: preview?.maskedEmail,
  };
}
