import { CONTACTS } from '../../core/contacts';
import { PACKAGES } from '../../core/packages';
import type { AppStore, PanelCount } from '../../core/types';
import { type EstimateRequest, submitEstimate } from './submit';
import { checkAddress, checkPhone, formatPhone, nationalDigits } from './validate';

const describe = (count: PanelCount) =>
  `${PACKAGES.find((p) => p.count === count)!.name}, ${count} панелей`;

export const formHtml = `
  <form class="request" novalidate>
    <p class="time">23:00</p>
    <h2>Порахуємо ваш дах</h2>
    <div class="request__pack" role="group" aria-labelledby="estimate-pack">
      <p id="estimate-pack">Ваш вибір: <b data-chosen></b></p>
      <div class="choices">${PACKAGES.map(
        (p) => `
        <button class="choice" type="button" data-count="${p.count}"><span class="choice__title">${p.count}<span class="sr"> панелей</span></span><span>${p.name}</span></button>`,
      ).join('')}
      </div>
    </div>
    <div class="field">
      <label for="estimate-address">Адреса будинку</label>
      <input id="estimate-address" name="address" type="text" autocomplete="address-line1" autocapitalize="sentences" enterkeyhint="next" required aria-describedby="estimate-address-hint">
      <p class="field__hint" id="estimate-address-hint">Місто чи село, вулиця, номер будинку</p>
    </div>
    <div class="field">
      <label for="estimate-phone">Телефон</label>
      <input id="estimate-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="send" required aria-describedby="estimate-phone-hint">
      <p class="field__hint" id="estimate-phone-hint">Наприклад, 067 123 45 67</p>
    </div>
    <button class="btn" type="submit" disabled>Отримати розрахунок</button>
    <p class="note note--error" role="alert" data-failure hidden></p>
  </form>
  <div class="request-done" hidden>
    <p class="time">23:00</p>
    <h2 tabindex="-1" aria-describedby="estimate-outcome"></h2>
    <p class="lead" id="estimate-outcome"></p>
    <dl><div><dt>Адреса</dt><dd data-address></dd></div><div><dt>Телефон</dt><dd data-phone></dd></div><div><dt>Комплект</dt><dd data-pack></dd></div></dl>
    <p data-stars></p>
    <button class="btn btn--quiet" type="button" data-back>Повернутися до форми</button>
  </div>`;

/** Wires the form up. `onDone` gets the number of panels in the request when it is answered, and null when the visitor returns to the form. */
export function mountForm(
  root: HTMLElement,
  store: AppStore,
  onDone: (sentCount: PanelCount | null) => void,
) {
  const get = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const form = get<HTMLFormElement>('.request'),
    done = get('.request-done'),
    failure = get('[data-failure]');
  const send = get<HTMLButtonElement>('[type=submit]'),
    title = get('.request-done h2'),
    chosen = get('[data-chosen]');

  const choices = [...root.querySelectorAll<HTMLButtonElement>('[data-count]')];
  choices.forEach((b) =>
    b.addEventListener('click', () =>
      store.set({ panelCount: Number(b.dataset.count) as PanelCount }),
    ),
  );
  const reopen = () => {
    done.hidden = true;
    form.hidden = false;
    onDone(null);
  };
  let shown = 0;
  store.subscribe(({ panelCount }) => {
    if (panelCount === shown) return;
    shown = panelCount;
    chosen.textContent = describe(panelCount);
    choices.forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.count) === panelCount)),
    );
    // Another package picked in the shop after sending: the answer no longer matches the roof, so the form comes back
    if (!done.hidden) reopen();
  });

  function field(selector: string, check: (value: string) => string) {
    const input = get<HTMLInputElement>(selector),
      hint = document.getElementById(input.getAttribute('aria-describedby')!)!,
      tip = hint.textContent!;
    const validate = () => {
      const message = check(input.value);
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      if (hint.textContent !== (message || tip)) hint.textContent = message || tip;
      return !message;
    };
    // Errors appear only on submit; after that they follow the typing and go away as soon as the value is fine
    input.addEventListener('input', () => {
      if (input.hasAttribute('aria-invalid')) validate();
    });
    return { input, validate };
  }
  const address = field('#estimate-address', checkAddress),
    phone = field('#estimate-phone', checkPhone),
    fields = [address, phone];
  phone.input.addEventListener('blur', () => {
    const digits = nationalDigits(phone.input.value);
    if (digits) phone.input.value = formatPhone(digits);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (send.getAttribute('aria-disabled')) return;
    failure.hidden = true;
    const wrong = fields.filter((f) => !f.validate());
    if (wrong.length) {
      wrong[0].input.focus();
      return;
    }
    const national = nationalDigits(phone.input.value)!;
    const request: EstimateRequest = {
      address: address.input.value.trim(),
      phone: `+380${national}`,
      panelCount: store.state.panelCount,
    };
    send.setAttribute('aria-disabled', 'true');
    send.textContent = 'Надсилаємо';
    let sent: boolean;
    try {
      ({ sent } = await submitEstimate(request));
    } catch {
      failure.textContent = `Не вдалося надіслати. Спробуйте ще раз або зателефонуйте: ${CONTACTS.phone}.`;
      failure.hidden = false;
      return;
    } finally {
      send.removeAttribute('aria-disabled');
      send.textContent = 'Отримати розрахунок';
    }
    // The fields may have changed while the request was on its way: the answer shows what was really sent
    title.textContent = sent ? 'Дякуємо' : 'Заявку не надіслано';
    get('#estimate-outcome').textContent = sent
      ? 'Заявку отримали. Передзвонимо [КОЛИ ПЕРЕДЗВОНИМО].'
      : 'Це попередній перегляд: форму ще не під’єднано. Ваші дані нікуди не пішли й ніде не збереглися.';
    get('[data-address]').textContent = request.address;
    get('[data-phone]').textContent = formatPhone(national);
    get('[data-pack]').textContent = describe(request.panelCount);
    get('[data-stars]').textContent =
      `Сузір’я над будинком склалося з ${request.panelCount} зірок: по одній на кожну панель вашого даху.`;
    form.hidden = true;
    done.hidden = false;
    onDone(request.panelCount);
    title.focus({ preventScroll: true });
  });
  get('[data-back]').addEventListener('click', () => {
    reopen();
    address.input.focus();
  });
  // Until this moment the browser itself would send the form, with the address and the phone in the page URL
  send.disabled = false;
}
