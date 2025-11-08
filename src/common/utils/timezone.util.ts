/**
 * Timezone utility for converting UTC to Egypt time (UTC+2)
 * Supabase stores all timestamps in UTC
 * This utility converts UTC to Egypt time for display
 */
export class TimezoneUtil {
  private static readonly EGYPT_TIMEZONE = 'Africa/Cairo';
  private static readonly EGYPT_UTC_OFFSET = 2; // UTC+2

  /**
   * Convert UTC date to Egypt time string
   * @param utcDate - Date stored in Supabase (UTC)
   * @returns Formatted Egypt time string (HH:mm:ss)
   */
  static formatEgyptTime(utcDate: Date | string): string {
    if (!utcDate) return '';

    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    
    // Create Egypt time by adding 2 hours to UTC
    const egyptDate = new Date(date.getTime() + this.EGYPT_UTC_OFFSET * 60 * 60 * 1000);

    return egyptDate.toLocaleString('en-EG', {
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
   * Convert UTC date to Egypt Date object
   * @param utcDate - Date stored in Supabase (UTC)
   * @returns Date object adjusted to Egypt time
   */
  static toEgyptDate(utcDate: Date | string): Date {
    if (!utcDate) return new Date();

    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    
    // Add 2 hours for Egypt timezone
    return new Date(date.getTime() + this.EGYPT_UTC_OFFSET * 60 * 60 * 1000);
  }

  /**
   * Get current time in Egypt timezone
   * @returns Current time in Egypt timezone
   */
  static now(): Date {
    return this.toEgyptDate(new Date());
  }

  /**
   * Format date as readable Egypt time string
   * @param utcDate - Date stored in Supabase (UTC)
   * @returns Formatted string: "2025-11-08 12:03:10"
   */
  static toISOString(utcDate: Date | string): string {
    if (!utcDate) return '';

    const egyptDate = this.toEgyptDate(utcDate);
    const year = egyptDate.getUTCFullYear();
    const month = String(egyptDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(egyptDate.getUTCDate()).padStart(2, '0');
    const hours = String(egyptDate.getUTCHours()).padStart(2, '0');
    const minutes = String(egyptDate.getUTCMinutes()).padStart(2, '0');
    const seconds = String(egyptDate.getUTCSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
}
