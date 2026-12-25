import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { describePackage } from '@/constants/packages';
import { formatPhone } from '@/lib/validation';
import type { EstimateAnswer } from '@/types/estimate';

interface EstimateResultProps {
  answer: EstimateAnswer;
  onBack: () => void;
}

/** Shows what was really sent: the fields may have changed while the request was on its way. */
export function EstimateResult({ answer: { request, sent }, onBack }: EstimateResultProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="request-done">
      <p className="time">23:00</p>
      <h2 ref={titleRef} tabIndex={-1} aria-describedby="estimate-outcome">
        {sent ? 'Дякуємо' : 'Заявку не надіслано'}
      </h2>
      <p className="lead" id="estimate-outcome">
        {sent
          ? 'Заявку отримали. Передзвонимо [КОЛИ ПЕРЕДЗВОНИМО].'
          : 'Це попередній перегляд: форму ще не під’єднано. Ваші дані нікуди не пішли й ніде не збереглися.'}
      </p>
      <dl>
        <div>
          <dt>Адреса</dt>
          <dd>{request.address}</dd>
        </div>
        <div>
          <dt>Телефон</dt>
          <dd data-phone>{formatPhone(request.phone.replace('+380', ''))}</dd>
        </div>
        <div>
          <dt>Комплект</dt>
          <dd>{describePackage(request.panelCount)}</dd>
        </div>
      </dl>
      <p data-stars>
        {`Сузір’я над будинком склалося з ${request.panelCount} зірок: по одній на кожну панель вашого даху.`}
      </p>
      <Button variant="quiet" data-back onClick={onBack}>
        Повернутися до форми
      </Button>
    </div>
  );
}
