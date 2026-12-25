/** Hour of the day as text, rounded to five minutes: 20.5 is "20:30". */
export function formatHour(hour: number): string {
  const minutes = Math.round(hour * 12) * 5,
    two = (n: number) => String(n).padStart(2, '0');
  return `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`;
}
