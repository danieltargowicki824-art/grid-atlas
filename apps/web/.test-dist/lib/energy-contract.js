"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveHorizon = resolveHorizon;
exports.assertNoZeroForMissing = assertNoZeroForMissing;
exports.isValidTerytCode = isValidTerytCode;
exports.normalizeMetricObservation = normalizeMetricObservation;
exports.createMissingObservation = createMissingObservation;
function resolveHorizon(now = new Date()) {
    const anchorYear = now.getUTCFullYear();
    return {
        anchorYear,
        forecastStartYear: anchorYear + 1,
        forecastEndYear: anchorYear + 5,
    };
}
function assertNoZeroForMissing(obs) {
    if (obs.status === "brak_danych" && obs.value !== null) {
        throw new Error("Metric with status brak_danych must have null value, never 0 or number.");
    }
}
function isValidTerytCode(level, code) {
    const normalized = code.trim();
    if (level === "teryt_wojewodztwo")
        return /^\d{2}$/.test(normalized);
    if (level === "teryt_powiat")
        return /^\d{4}$/.test(normalized);
    if (level === "teryt_gmina")
        return /^\d{7}$/.test(normalized);
    return normalized.length >= 3;
}
function normalizeMetricObservation(input) {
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
    const observation = {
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
function createMissingObservation(source, observedAt, geo) {
    return normalizeMetricObservation({
        value: null,
        unit: "brak",
        source,
        observedAt,
        geo,
        status: "brak_danych",
    });
}
