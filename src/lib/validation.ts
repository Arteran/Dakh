/** Each check returns a message for the visitor, or an empty string when the value is fine. */

export function checkAddress(value: string): string {
  const text = value.trim();
  if (!text) return 'Вкажіть адресу будинку, дах якого рахуємо.';
  if ((text.match(/\p{L}/gu) ?? []).length < 3) return 'Додайте місто чи село та вулицю.';
  if (!/\d/.test(text) && !/б\s*[/\\.]\s*н|(^|\s)бн(\s|$)|без номер[ау]/iu.test(text))
    return 'Додайте номер будинку. Якщо його немає, напишіть «б/н».';
  return '';
}

/** Nine digits after +380, or null. Accepts 067…, 67…, 8 067…, 380…, +380 (0)67… with any separators. A foreign or unfinished number must not turn into another one: after + or 00 the country code is required, and without them it is not taken for the start of a local number. */
export function nationalDigits(value: string): string | null {
  const digits = value.replace(/\D/g, '').replace(/^00/, '');
  const match = digits.match(
    isInternational(value) ? /^380?0?([3-9]\d{8})$/ : /^(?:380?|80|0)?0?((?!380|80)[3-9]\d{8})$/,
  );
  return match ? match[1] : null;
}

const isInternational = (value: string) => /^\s*(\+|00)/.test(value);

export function checkPhone(value: string): string {
  const text = value.trim();
  if (!text) return 'Вкажіть телефон, щоб ми могли передзвонити.';
  if (/\p{L}/u.test(text)) return 'У номері мають бути лише цифри.';
  if (nationalDigits(text)) return '';
  const digits = text.replace(/\D/g, '').replace(/^00/, '');
  if (isInternational(text) && !/^(3|38|380.*)?$/.test(digits))
    return 'Потрібен український номер, він починається з +380 або 0.';
  const local = digits.replace(/^(380|80|0)/, '');
  if (local.length < 9) return 'Не вистачає цифр. Приклад: 067 123 45 67.';
  if (local.length > 9) return 'Забагато цифр. Приклад: 067 123 45 67.';
  return 'Перевірте код оператора. Приклад: 067 123 45 67.';
}

export function formatPhone(national: string): string {
  return `+380 ${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5, 7)} ${national.slice(7)}`;
}
