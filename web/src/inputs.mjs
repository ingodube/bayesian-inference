// Parsing and validation only; derived prior quantities belong to R.
export function parseNumber(text, field = {}) {
  const raw = String(text ?? "").trim();
  if (!raw) return { value: null, error: "Enter a value." };
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw))
    return { value: null, error: "Use a decimal point, for example 0.5. Scientific notation is accepted." };
  const value = Number(raw);
  if (!Number.isFinite(value)) return { value: null, error: "Enter a finite number." };
  if (field.integer && !Number.isSafeInteger(value)) return { value: null, error: "Enter a whole number." };
  if (field.positive && value <= 0) return { value: null, error: "Enter a value greater than 0." };
  if (field.min != null && value < field.min) return { value: null, error: `Enter a value of at least ${field.min}.` };
  if (field.max != null && value > field.max) return { value: null, error: `Enter a value no greater than ${field.max}.` };
  return { value, error: "" };
}
export function parseFields(fields, draft) {
  /** @type {Record<string, number>} */
  const values = {};
  for (const field of fields) {
    const parsed = parseNumber(draft[field.key], field);
    if (parsed.value === null) return null;
    values[field.key] = parsed.value;
  }
  return values;
}
export function priorFields(family) {
  if (family === "Normal") return [
    { key: "m", label: "Prior location μ₀", help: "The center of your prior for μ." },
    { key: "v", label: "Prior variance V₀", positive: true, help: "The variance of your prior for μ, not the variance of the observations." },
  ];
  const shape = { key: "a", label: "Shape α", positive: true };
  const beta = { key: "b", label: family === "Beta" ? "Shape β" : family === "Gamma" ? "Rate β" : "Scale β", positive: true };
  return family === "Normal–Inverse-Gamma" ? [
    { key: "m", label: "Prior location μ₀" },
    { key: "k", label: "Mean strength κ₀", positive: true, help: "Conditional prior variance of μ is σ² / κ₀." }, shape, beta,
  ] : [shape, beta];
}
