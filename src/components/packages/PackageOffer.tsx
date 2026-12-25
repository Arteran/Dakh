import { ButtonLink } from '@/components/ui/Button';
import { packageOf } from '@/constants/packages';
import { useChoices } from '@/contexts/ChoicesContext';

export function PackageOffer() {
  const { panelCount } = useChoices();

  return (
    <div className="next">
      <dl>
        <div>
          <dt>Ціна</dt>
          <dd>[ЦІНА]</dd>
        </div>
        <div>
          <dt>Виробіток</dt>
          <dd>[кВт·год на рік]</dd>
        </div>
      </dl>
      <ButtonLink href="#estimate">Порахувати «{packageOf(panelCount).name}»</ButtonLink>
    </div>
  );
}
