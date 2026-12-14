"use client";

import React from "react";
import {
  getDealAttentionBadge,
  getLocationConfidence,
  getLocationConfidenceLabel,
  type DealAttentionLevel,
  type LocationConfidence,
} from "../lib/workflow-helpers";

interface LocationConfidenceBadgeProps {
  woj?: string | null;
  gmina?: string | null;
  isLocationEstimated?: boolean;
  className?: string;
}

const CONFIDENCE_STYLES: Record<LocationConfidence, string> = {
  verified: "border-emerald-500/50 bg-emerald-950/50 text-emerald-200",
  estimated: "border-amber-500/50 bg-amber-950/50 text-amber-200",
  missing: "border-zinc-700 bg-zinc-900 text-zinc-400",
};

export function LocationConfidenceBadge({
  woj,
  gmina,
  isLocationEstimated,
  className = "",
}: LocationConfidenceBadgeProps) {
  const confidence = getLocationConfidence({ woj, gmina, isLocationEstimated });
  const label = getLocationConfidenceLabel(confidence);

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${CONFIDENCE_STYLES[confidence]} ${className}`}
      title={label}
    >
      {label}
    </span>
  );
}

interface DealAttentionBadgeProps {
  blockedCount?: number;
  pendingStepsCount?: number;
  stageLabel?: string | null;
  className?: string;
}

const ATTENTION_STYLES: Record<DealAttentionLevel, string> = {
  blocked: "border-rose-500/60 bg-rose-950/60 text-rose-200",
  action: "border-sky-500/50 bg-sky-950/50 text-sky-200",
  ok: "border-zinc-700 bg-zinc-900 text-zinc-300",
};

export function DealAttentionBadge({
  blockedCount,
  pendingStepsCount,
  stageLabel,
  className = "",
}: DealAttentionBadgeProps) {
  const badge = getDealAttentionBadge({
    blockedCount,
    pendingStepsCount,
    stageLabel,
  });

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${ATTENTION_STYLES[badge.level]} ${className}`}
      title={badge.label}
    >
      {badge.label}
    </span>
  );
}
