/** 148 -> "2h 28m", 45 -> "45m", 120 -> "2h", null -> "" */
export function formatDuration(minutes?: number | null): string {
  if (!minutes || minutes < 1) return '';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** "2026-11-13T10:00:00Z" -> "13 Nov 2026" */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** 4 -> "4.0", 4.25 -> "4.3" */
export function formatRating(value: number): string {
  return value.toFixed(1);
}

/** (1, 'review') -> "1 review", (3, 'review') -> "3 reviews" */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * Turns a title into a stable colour hue (0-359), so every movie without a
 * poster always gets the same placeholder colour.
 */
export function titleToHue(title: string): number {
  let hash = 0;
  for (const char of title) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 360;
  }
  return hash;
}
