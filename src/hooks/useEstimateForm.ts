import { useState } from 'react';
import { flushSync } from 'react-dom';
import { useForm } from 'react-hook-form';
import { CONTACTS } from '@/constants/contacts';
import { useChoices } from '@/contexts/ChoicesContext';
import { nationalDigits } from '@/lib/validation';
import { estimateService } from '@/services/estimate';
import type { EstimateAnswer, EstimateFields } from '@/types/estimate';

const FAILURE = `Не вдалося надіслати. Спробуйте ще раз або зателефонуйте: ${CONTACTS.phone}.`;

/** The request for a calculation: what is typed, what was answered. */
export function useEstimateForm() {
  const { panelCount } = useChoices();
  const form = useForm<EstimateFields>({ defaultValues: { address: '', phone: '' } });
  const [answer, setAnswer] = useState<EstimateAnswer | null>(null);

  // Another package picked in the shop after sending: the answer no longer matches the roof, so the form comes back
  const [lastCount, setLastCount] = useState(panelCount);
  if (panelCount !== lastCount) {
    setLastCount(panelCount);
    setAnswer(null);
  }

  const send = form.handleSubmit(async ({ address, phone }) => {
    const request = {
      address: address.trim(),
      phone: `+380${nationalDigits(phone)}`,
      panelCount,
    };
    try {
      const { sent } = await estimateService.send(request);
      setAnswer({ request, sent });
    } catch {
      form.setError('root', { message: FAILURE });
    }
  });

  const goBack = () => {
    // The field has to be on the screen before it can take the focus
    flushSync(() => setAnswer(null));
    form.setFocus('address');
  };

  return { form, answer, send, goBack };
}
