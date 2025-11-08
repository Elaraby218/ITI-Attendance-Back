/**
 * Timezone utility for formatting dates in Egypt timezone
 * Since Node.js process.env.TZ is set to 'Africa/Cairo',
 * all timestamps are already in Egypt timezone.
 * This utility just formats them for display.
 */
export class TimezoneUtil {
  private static readonly EGYPT_TIMEZONE = 'Africa/Cairo';

  /**
   * Format date as Egypt time string
   * The date is already in Egypt timezone (no conversion needed)
   * @param utcDate - Date (already in Egypt timezone from Node.js)
   * @returns Formatted Egypt time string (DD/MM/YYYY HH:MM:SS)
   */
  static formatEgyptTime(utcDate: Date | string): string {
    if (!utcDate) return '';

    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    
    // Use toLocaleString with Egypt locale - already formatted correctly
    return date.toLocaleString('en-EG', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  }

  /**
   * Get date object in Egypt timezone
   * Since process.env.TZ is set, just return the date as-is
   * @param utcDate - Date
   * @returns Date object in Egypt timezone
   */
  static toEgyptDate(utcDate: Date | string): Date {
    if (!utcDate) return new Date();

    return typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
  }

  /**
   * Get current time in Egypt timezone
   * @returns Current time (already in Egypt timezone due to process.env.TZ)
   */
  static now(): Date {
    return new Date();
  }

  /**
   * Format date as readable Egypt time ISO string
   * @param utcDate - Date (already in Egypt timezone)
   * @returns Formatted string: "2025-11-08 12:03:10"
   */
  static toISOString(utcDate: Date | string): string {
    if (!utcDate) return '';

    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
}
