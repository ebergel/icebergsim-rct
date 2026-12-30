// Presentation-only number formatting. No statistics here.

export function fmt(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined) return "—";
  return value.toFixed(digits);
}

export function fmtPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function fmtCi(
  ci: [number | null, number | null] | undefined,
  digits = 3,
): string {
  if (!ci || ci[0] === null || ci[1] === null) return "—";
  return `[${ci[0].toFixed(digits)}, ${ci[1].toFixed(digits)}]`;
}

// Tick marks for a log-scale p-value axis: one label per power of ten (Plotly's defaults print
// "100µ" and bare "2" and "5"), at most about seven labels however small the p-values get.
export function pValueTicks(pValues: number[]): { dtick: number; exponentformat: string } {
  const smallest = pValues.reduce((low, p) => (p > 0 && p < low ? p : low), 1);
  const decades = Math.ceil(-Math.log10(smallest));
  return {
    dtick: Math.max(1, Math.ceil(decades / 6)),
    exponentformat: decades > 8 ? "power" : "none",
  };
}

// The engine's messages cite sections of the internal specification. They stay in the exported
// data; on screen they are noise.
export function withoutReferences(text: string): string {
  return text
    .replace(/,? matching the (SPEC|AXIOMS) §[\d.]+ formula/g, "")
    .replace(/\s*\((SPEC|AXIOMS) §[^)]*\)/g, "");
}
