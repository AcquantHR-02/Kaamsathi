"use client";

import { useEffect, useState } from "react";
import { paymentScreenshotPath } from "../utils/paymentLabels";

export type Screenshot =
  | { status: "none" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; url: string; type: string; size: number };

type Loaded = { id: string; result: Exclude<Screenshot, { status: "none" | "loading" }> };

/**
 * Payment proof as a blob URL (an <img src> can't send the session, and the reply is `no-store`).
 * The result is keyed by payment id, so switching payments shows "loading" without a sync setState,
 * and the old blob URL is revoked when the payment changes or the drawer unmounts.
 */
export function usePaymentScreenshot(id: string | null, enabled: boolean): Screenshot {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!id || !enabled) return;
    const controller = new AbortController();
    let url: string | null = null;

    fetch(paymentScreenshotPath(id), { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        setLoaded({ id, result: { status: "ready", url, type: blob.type, size: blob.size } });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ id, result: { status: "error" } });
      });

    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, enabled]);

  if (!id || !enabled) return { status: "none" };
  return loaded?.id === id ? loaded.result : { status: "loading" };
}
