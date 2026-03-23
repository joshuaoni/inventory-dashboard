/**
 * Format a date string or Date object to date-only (no time).
 * @param date - Date string (ISO format) or Date object
 * @returns Formatted date string (e.g., "27 Jan 2026") or "N/A" if invalid
 */
export function formatDateOnly(
  date: string | Date | undefined | null
): string {
  if (!date) return 'N/A';
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return 'N/A';
    const day = d.getDate().toString().padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  } catch {
    return 'N/A';
  }
}

/**
 * Format a date string or Date object to a readable date-only format.
 * @param date - Date string (ISO format) or Date object
 * @returns Formatted date string (e.g., "27 Jan 2026") or "N/A" if invalid
 */
export function formatDate(date: string | Date | undefined | null): string {
  return formatDateOnly(date);
}

/**
 * Format a date to a longer format (e.g., "27 January 2026")
 */
export function formatDateLong(date: string | Date | undefined | null): string {
  return formatDateTimeShort(date);
}

/**
 * Format a date with time for timelines (e.g., "10:40am | 20 Nov 2025")
 */
export function formatDateWithTime(date: string | Date | undefined | null): string {
  return formatDateTimeShort(date);
}

/**
 * Format a date/time as \"12 Feb, 2026, 4:00PM\"
 */
export function formatDateTimeShort(
  date: string | Date | undefined | null
): string {
  if (!date) return 'N/A';

  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return 'N/A';

    const day = d.getDate().toString().padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getMonth()];
    const year = d.getFullYear();

    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;

    return `${day} ${month}, ${year}, ${hours}:${minutes}${ampm}`;
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'N/A';
  }
}
