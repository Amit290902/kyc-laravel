import type { ReactNode } from 'react';
export default function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string[]; hint?: string; children: ReactNode }) {
  return <div className="field"><label htmlFor={name}>{label}</label>{children}{error ? <small id={`${name}-error`} className="field-error" role="alert">{error[0]}</small> : hint ? <small>{hint}</small> : null}</div>;
}
