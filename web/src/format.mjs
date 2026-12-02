export function formatNumber(value, precision = 6) {
  if (value == null || !Number.isFinite(value)) return "Not defined";
  const magnitude = Math.abs(value);
  return new Intl.NumberFormat("en", {
    maximumSignificantDigits: precision,
    notation: magnitude !== 0 && (magnitude >= 1e7 || magnitude < 1e-4) ? "scientific" : "standard",
  }).format(value);
}
export function formatInterval(lower, upper) {
  let precision = 6;
  while (precision < 16 && lower !== upper && formatNumber(lower, precision) === formatNumber(upper, precision)) precision++;
  return [formatNumber(lower, precision), formatNumber(upper, precision)];
}
