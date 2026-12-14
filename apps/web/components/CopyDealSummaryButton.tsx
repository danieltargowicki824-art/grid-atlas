"use client";

import React, { useState } from "react";
import {
  formatDealClipboardSummary,
  type DealWorkflowSummaryInput,
} from "../lib/workflow-helpers";

interface CopyDealSummaryButtonProps {
  deal: DealWorkflowSummaryInput;
  className?: string;
}

export function CopyDealSummaryButton({
  deal,
  className = "",
}: CopyDealSummaryButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const text = formatDealClipboardSummary(deal, origin);

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition ${
        copied
          ? "border-emerald-500/60 bg-emerald-950/60 text-emerald-200"
          : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800"
      } ${className}`}
      title="Skopiuj podsumowanie tematu wraz z lokalizacją i linkiem do mapy"
    >
      <span>{copied ? "Skopiowano skrót" : "Kopiuj skrót"}</span>
    </button>
  );
}
