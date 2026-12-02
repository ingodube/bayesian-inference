import { useId, useState } from "react";
import type { Field } from "./types";
import { parseNumber } from "./inputs.mjs";

export function NumberField({ field, value, onChange }: { field: Field; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const parsed = parseNumber(value, field);
  const error = (touched || value !== "") ? parsed.error : "";
  return <label className="field" htmlFor={id}>
    <span>{field.label}</span>
    <input id={id} type="text" inputMode={field.integer ? "numeric" : "decimal"} lang="en"
      autoComplete="off" spellCheck={false} required value={value}
      aria-invalid={!!error} aria-describedby={`${id}-help`}
      onBlur={() => setTouched(true)} onChange={e => onChange(e.target.value)} />
    <small id={`${id}-help`} className={error ? "field-error" : ""}>{error || field.help || "Use a decimal point, e.g. 0.5."}</small>
  </label>;
}
