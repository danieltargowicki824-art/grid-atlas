export type LocationConfidence = "verified" | "estimated" | "missing";

export type DealAttentionLevel = "blocked" | "action" | "ok";

export interface DealWorkflowSummaryInput {
  title: string;
  sourceLabel?: string | null;
  woj?: string | null;
  gmina?: string | null;
  isLocationEstimated?: boolean;
  stageLabel?: string | null;
  deadlineLabel?: string | null;
  blockedCount?: number;
  pendingStepsCount?: number;
  mapHref?: string | null;
}

export interface DealAttentionBadge {
  level: DealAttentionLevel;
  label: string;
}

export function getLocationConfidence(input: {
  woj?: string | null;
  gmina?: string | null;
  isLocationEstimated?: boolean;
}): LocationConfidence {
  const hasRegion = Boolean(input.woj && input.woj.trim());
  const hasMunicipality = Boolean(input.gmina && input.gmina.trim());

  if (!hasRegion && !hasMunicipality) return "missing";
  if (input.isLocationEstimated || !hasMunicipality) return "estimated";
  return "verified";
}

export function getLocationConfidenceLabel(confidence: LocationConfidence): string {
  switch (confidence) {
    case "verified":
      return "Lokalizacja pewna";
    case "estimated":
      return "Lokalizacja szacowana";
    case "missing":
      return "Brak lokalizacji";
  }
}

export function getDealAttentionBadge(input: {
  blockedCount?: number;
  pendingStepsCount?: number;
  stageLabel?: string | null;
}): DealAttentionBadge {
  const blocked = input.blockedCount ?? 0;
  const pending = input.pendingStepsCount ?? 0;

  if (blocked > 0) {
    return {
      level: "blocked",
      label: blocked === 1 ? "1 blokada" : `${blocked} blokady`,
    };
  }

  if (pending > 0) {
    return {
      level: "action",
      label: pending === 1 ? "1 otwarty krok" : `${pending} otwarte kroki`,
    };
  }

  return {
    level: "ok",
    label: input.stageLabel?.trim() || "Bez blokad",
  };
}

export function formatDealClipboardSummary(
  item: DealWorkflowSummaryInput,
  origin = ""
): string {
  const locationParts = [item.woj, item.gmina]
    .map((p) => p?.trim())
    .filter(Boolean);
  const locationText =
    locationParts.length > 0 ? locationParts.join(" / ") : "lokalizacja nieokreślona";

  const confidence = getLocationConfidence(item);
  const confidenceTag =
    confidence === "verified"
      ? "pewna"
      : confidence === "estimated"
        ? "szacowana"
        : "brak";

  const statusParts: string[] = [];
  if (item.stageLabel?.trim()) statusParts.push(`etap: ${item.stageLabel.trim()}`);
  if (item.deadlineLabel?.trim()) statusParts.push(`termin: ${item.deadlineLabel.trim()}`);
  if (typeof item.blockedCount === "number" && item.blockedCount > 0) {
    statusParts.push(`blokady: ${item.blockedCount}`);
  }
  if (typeof item.pendingStepsCount === "number" && item.pendingStepsCount > 0) {
    statusParts.push(`otwarte kroki: ${item.pendingStepsCount}`);
  }

  const lines = [
    item.title.trim(),
    `Źródło: ${item.sourceLabel?.trim() || "nieokreślone"} | Lokalizacja: ${locationText} (${confidenceTag})`,
  ];

  if (statusParts.length > 0) {
    lines.push(`Status: ${statusParts.join(" | ")}`);
  }

  if (item.mapHref) {
    const cleanOrigin = origin.replace(/\/$/, "");
    const cleanHref = item.mapHref.startsWith("/")
      ? item.mapHref
      : `/${item.mapHref}`;
    const fullMapUrl = cleanOrigin ? `${cleanOrigin}${cleanHref}` : cleanHref;
    lines.push(`Mapa: ${fullMapUrl}`);
  }

  return lines.join("\n");
}
