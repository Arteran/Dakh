import type { FormEvent } from 'react';
import { useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { checkAddress, checkPhone, formatPhone, nationalDigits } from '@/lib/validation';
import type { EstimateFields } from '@/types/estimate';
import { PackagePicker } from './PackagePicker';

interface EstimateFormProps {
  /** The answer is shown instead. The form stays on the page and keeps what was typed. */
  isHidden: boolean;
  onSubmit: (e: FormEvent) => void;
}

export function EstimateForm({ isHidden, onSubmit }: EstimateFormProps) {
  const { register, setValue, formState } = useFormContext<EstimateFields>();
  const { errors, isSubmitting } = formState;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isSubmitting) onSubmit(e);
  };

  // In the order of the page: the first field with a mistake takes the focus
  const address = register('address', { validate: (value) => checkAddress(value) || true });
  const phone = register('phone', {
    validate: (value) => checkPhone(value) || true,
    onBlur: (e) => {
      const digits = nationalDigits(e.target.value);
      if (digits) setValue('phone', formatPhone(digits));
    },
  });

  return (
    <form className="request" noValidate hidden={isHidden} onSubmit={handleSubmit}>
      <p className="time">23:00</p>
      <h2>Порахуємо ваш дах</h2>
      <PackagePicker />
      <Field
        id="estimate-address"
        label="Адреса будинку"
        hint="Місто чи село, вулиця, номер будинку"
        error={errors.address?.message}
        type="text"
        autoComplete="address-line1"
        autoCapitalize="sentences"
        enterKeyHint="next"
        required
        {...address}
      />
      <Field
        id="estimate-phone"
        label="Телефон"
        hint="Наприклад, 067 123 45 67"
        error={errors.phone?.message}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        enterKeyHint="send"
        required
        {...phone}
      />
      <Button type="submit" aria-disabled={isSubmitting || undefined}>
        {isSubmitting ? 'Надсилаємо' : 'Отримати розрахунок'}
      </Button>
      {errors.root && (
        <p className="note note--error" role="alert">
          {errors.root.message}
        </p>
      )}
    </form>
  );
}
