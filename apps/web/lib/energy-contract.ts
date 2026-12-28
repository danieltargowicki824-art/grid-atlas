export type MetricStatus =
  | "pomiar"
  | "wartosc_raportowana"
  | "estymacja"
  | "prognoza"
  | "brak_danych";

export type GeoLevel = "teryt_gmina" | "teryt_powiat" | "teryt_wojewodztwo" | "obszar_dzialka";

export interface GeoScope {
  level: GeoLevel;
  code: string;
  label?: string;
}

export interface MetricObservation {
  value: number | null;
  unit: "MW" | "MWh" | "GWh" | "PLN_MWh" | "pct" | "brak";
  source: string;
  observedAt: string; // ISO date or period
  geo: GeoScope;
  status: MetricStatus;
}

export interface HorizonWindow {
  anchorYear: number;
  forecastStartYear: number;
  forecastEndYear: number;
}

export function resolveHorizon(now: Date = new Date()): HorizonWindow {
  const anchorYear = now.getUTCFullYear();
  return {
    anchorYear,
    forecastStartYear: anchorYear + 1,
    forecastEndYear: anchorYear + 5,
  };
}

export function assertNoZeroForMissing(obs: MetricObservation): void {
  if (obs.status === "brak_danych" && obs.value !== null) {
    throw new Error("Metric with status brak_danych must have null value, never 0 or number.");
  }
}
export function isValidTerytCode(level: GeoLevel, code: string): boolean {
  const normalized = code.trim();
  if (level === "teryt_wojewodztwo") return /^\d{2}$/.test(normalized);
  if (level === "teryt_powiat") return /^\d{4}$/.test(normalized);
  if (level === "teryt_gmina") return /^\d{7}$/.test(normalized);
  return normalized.length >= 3;
}

export type AssetTechnology = "pv" | "wind_onshore" | "bess" | "hybrid";

export interface EnergyBalanceProfile {
  technology: AssetTechnology;
  connectionCapacityMw: MetricObservation;
  peakPowerMw: MetricObservation;
  grossGenerationMwh: MetricObservation;
  gridImportMwh: MetricObservation;
  selfConsumptionMwh: MetricObservation;
  // Jawne rozdzielenie: deficyt roczny energii nie oznacza dostępności przyłącza ani rentowności.
  annualEnergyBalanceNote: string;
}

export interface RawMetricInput {
  value: number | null | undefined;
  unit?: MetricObservation["unit"];
  source: string;
  observedAt: string;
  geo: GeoScope;
  status: MetricStatus;
}

export function normalizeMetricObservation(input: RawMetricInput): MetricObservation {
  if (!isValidTerytCode(input.geo.level, input.geo.code)) {
    throw new Error(`Invalid geo code for ${input.geo.level}: ${input.geo.code}`);
  }

  if (input.status === "brak_danych") {
    if (input.value !== null && input.value !== undefined) {
      throw new Error("Metric with status brak_danych cannot carry a numeric value.");
    }
    return {
      value: null,
      unit: "brak",
      source: input.source.trim(),
      observedAt: input.observedAt.trim(),
      geo: {
        level: input.geo.level,
        code: input.geo.code.trim(),
        ...(input.geo.label ? { label: input.geo.label.trim() } : {}),
      },
      status: "brak_danych",
    };
  }

  const normalizedValue = input.value ?? null;
  const observation: MetricObservation = {
    value: normalizedValue,
    unit: input.unit ?? "brak",
    source: input.source.trim(),
    observedAt: input.observedAt.trim(),
    geo: {
      level: input.geo.level,
      code: input.geo.code.trim(),
      ...(input.geo.label ? { label: input.geo.label.trim() } : {}),
    },
    status: input.status,
  };

  assertNoZeroForMissing(observation);
  return observation;
}

export interface RawMetricInput {
  value: number | null | undefined;
  unit?: MetricObservation["unit"];
  source: string;
  observedAt: string;
  geo: GeoScope;
  status: MetricStatus;
}

export function normalizeMetricObservation(input: RawMetricInput): MetricObservation {
  if (!isValidTerytCode(input.geo.level, input.geo.code)) {
    throw new Error(`Invalid geo code for ${input.geo.level}: ${input.geo.code}`);
  }

  if (input.status === "brak_danych") {
    if (input.value !== null && input.value !== undefined) {
      throw new Error("Metric with status brak_danych cannot carry a numeric value.");
    }
    return {
      value: null,
      unit: "brak",
      source: input.source.trim(),
      observedAt: input.observedAt.trim(),
      geo: {
        level: input.geo.level,
        code: input.geo.code.trim(),
        ...(input.geo.label ? { label: input.geo.label.trim() } : {}),
      },
      status: "brak_danych",
    };
  }

  const normalizedValue = input.value ?? null;
  const observation: MetricObservation = {
    value: normalizedValue,
    unit: input.unit ?? "brak",
    source: input.source.trim(),
    observedAt: input.observedAt.trim(),
    geo: {
      level: input.geo.level,
      code: input.geo.code.trim(),
      ...(input.geo.label ? { label: input.geo.label.trim() } : {}),
    },
    status: input.status,
  };

  assertNoZeroForMissing(observation);
  return observation;
}
