"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import type { PlanId } from "@/components/founder/FounderBillingCard";

const HINT = "give me interns who have experience in Stripe integration";

type Props = {
  firstName: string;
  onUpgrade?: (target: PlanId, reason?: string) => void;
};

/**
 * Lovable-style prompt for authenticated founders on /founder/home.
 * Creates a role from freeform text and opens the real agent workspace.
 */
export default function FounderHomePrompt({ firstName, onUpgrade }: Props) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const query = value.trim() || HINT;
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/founder/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ query }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 402 && data?.upgradeTarget) {
        onUpgrade?.(data.upgradeTarget, data.error);
        setBusy(false);
        return;
      }
      if (!res.ok || !data?.success || !data?.next) {
        setError(data?.error || "Could not start search. Please try again.");
        setBusy(false);
        return;
      }
      window.location.href = data.next.includes("pane=")
        ? data.next.replace(/pane=[^&]+/, "pane=chat")
        : `${data.next}${data.next.includes("?") ? "&" : "?"}pane=chat`;
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="relative z-20 mx-auto w-full max-w-[720px] px-5 text-center">
      <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-extrabold tracking-tight text-black">
        Hey! {firstName}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm font-medium text-black/50">
        Describe who you want to hire. We&apos;ll open your agent workspace with real builder matches.
      </p>

      <div className="mt-8 rounded-[28px] border border-black/10 bg-white/95 p-3 text-left shadow-[0_20px_60px_rgba(5,5,5,0.12)] backdrop-blur-sm sm:p-4">
        <label htmlFor="founder-home-prompt" className="sr-only">
          Describe who you want to hire
        </label>
        <textarea
          id="founder-home-prompt"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          rows={5}
          placeholder={HINT}
          disabled={busy}
          className="min-h-[140px] w-full resize-none border-0 bg-transparent px-2 py-2 text-[15px] leading-relaxed text-black outline-none placeholder:text-black/35 sm:min-h-[160px] sm:text-base"
        />
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <p className="text-xs text-black/40">Press ⌘ Enter to search</p>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy}
            aria-label="Start search"
            className="inline-flex h-11 min-w-[11rem] items-center justify-center gap-2 rounded-full bg-[#ff7417] px-5 text-sm font-bold text-white transition hover:bg-[#e56610] disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {busy ? "Searching…" : "Find builders"}
          </button>
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
    </div>
  );
}
