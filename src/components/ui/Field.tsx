import type { ComponentProps } from 'react';

interface FieldProps extends ComponentProps<'input'> {
  id: string;
  label: string;
  hint: string;
  /** Takes the place of the hint and says what to correct. */
  error?: string;
}

export function Field({ id, label, hint, error, ...props }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-describedby={`${id}-hint`}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      <p className="field__hint" id={`${id}-hint`}>
        {error || hint}
      </p>
    </div>
  );
}
