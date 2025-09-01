// lib/utils/format.ts

import { 
    format as dateFnsFormat,
    formatDistance,
    formatRelative,
    formatDuration as dateFnsDuration,
    isToday,
    isYesterday,
    isThisWeek,
    isThisMonth,
    isThisYear,
    parseISO,
    differenceInSeconds,
    differenceInMinutes,
    differenceInHours,
    differenceInDays,
    intervalToDuration
  } from 'date-fns';
  import { enUS, es, fr, de, ja, zh, ko, pt, ru, ar } from 'date-fns/locale';
  
  // ============================================================================
  // Types
  // ============================================================================
  
  export interface FormatOptions {
    locale?: string;
    timezone?: string;
    format?: string;
    relative?: boolean;
    abbreviated?: boolean;
    precision?: number;
  }
  
  export interface CurrencyFormatOptions {
    currency?: string;
    locale?: string;
    showSymbol?: boolean;
    showCode?: boolean;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  }
  
  export interface NumberFormatOptions {
    locale?: string;
    style?: 'decimal' | 'percent' | 'scientific' | 'engineering' | 'compact';
    notation?: 'standard' | 'scientific' | 'engineering' | 'compact';
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    useGrouping?: boolean;
  }
  
  // ============================================================================
  // Date & Time Formatting
  // ============================================================================
  
  const locales = {
    en: enUS,
    es: es,
    fr: fr,
    de: de,
    ja: ja,
    zh: zh,
    ko: ko,
    pt: pt,
    ru: ru,
    ar: ar,
  };
  
  /**
   * Format date with various options
   */
  export function formatDate(
    date: Date | string | number,
    options: FormatOptions = {}
  ): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    
    if (isNaN(d.getTime())) {
      return 'Invalid date';
    }
  
    const locale = locales[options.locale as keyof typeof locales] || enUS;
    const format = options.format || 'PPP';
  
    if (options.relative) {
      return formatRelativeDate(d, options);
    }
  
    return dateFnsFormat(d, format, { locale });
  }
  
  /**
   * Format relative date
   */
  export function formatRelativeDate(
    date: Date | string | number,
    options: FormatOptions = {}
  ): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    const now = new Date();
    const locale = locales[options.locale as keyof typeof locales] || enUS;
  
    if (isToday(d)) {
      return 'Today';
    }
  
    if (isYesterday(d)) {
      return 'Yesterday';
    }
  
    if (isThisWeek(d)) {
      return dateFnsFormat(d, 'EEEE', { locale });
    }
  
    if (isThisMonth(d)) {
      return dateFnsFormat(d, 'MMM d', { locale });
    }
  
    if (isThisYear(d)) {
      return dateFnsFormat(d, 'MMM d', { locale });
    }
  
    return dateFnsFormat(d, 'MMM d, yyyy', { locale });
  }
  
  /**
   * Format time
   */
  export function formatTime(
    date: Date | string | number,
    options: FormatOptions = {}
  ): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    const locale = locales[options.locale as keyof typeof locales] || enUS;
    const format = options.format || 'HH:mm';
  
    return dateFnsFormat(d, format, { locale });
  }
  
  /**
   * Format date and time
   */
  export function formatDateTime(
    date: Date | string | number,
    options: FormatOptions = {}
  ): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    const locale = locales[options.locale as keyof typeof locales] || enUS;
    const format = options.format || 'PPp';
  
    return dateFnsFormat(d, format, { locale });
  }
  
  /**
   * Format duration
   */
  export function formatDuration(
    milliseconds: number,
    options: FormatOptions = {}
  ): string {
    if (milliseconds < 0) {
      return '0s';
    }
  
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
  
    if (options.abbreviated) {
      if (days > 0) {
        return `${days}d ${hours % 24}h`;
      }
      if (hours > 0) {
        return `${hours}h ${minutes % 60}m`;
      }
      if (minutes > 0) {
        return `${minutes}m`;
      }
      return `${seconds}s`;
    }
  
    const duration = intervalToDuration({
      start: 0,
      end: milliseconds,
    });
  
    if (days > 0) {
      return `${days} ${days === 1 ? 'day' : 'days'}, ${hours % 24} ${hours % 24 === 1 ? 'hour' : 'hours'}`;
    }
    if (hours > 0) {
      return `${hours} ${hours === 1 ? 'hour' : 'hours'}, ${minutes % 60} ${minutes % 60 === 1 ? 'minute' : 'minutes'}`;
    }
    if (minutes > 0) {
      return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
    }
    return `${seconds} ${seconds === 1 ? 'second' : 'seconds'}`;
  }
  
  /**
   * Format time ago
   */
  export function formatTimeAgo(
    date: Date | string | number,
    options: FormatOptions = {}
  ): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    const locale = locales[options.locale as keyof typeof locales] || enUS;
  
    return formatDistance(d, new Date(), {
      addSuffix: true,
      locale,
    });
  }
  
  /**
   * Format countdown
   */
  export function formatCountdown(
    targetDate: Date | string | number,
    options: FormatOptions = {}
  ): string {
    const target = typeof targetDate === 'string' ? parseISO(targetDate) : new Date(targetDate);
    const now = new Date();
    
    if (target < now) {
      return 'Expired';
    }
  
    const diff = target.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  }
  
  // ============================================================================
  // Number Formatting
  // ============================================================================
  
  /**
   * Format number with options
   */
  export function formatNumber(
    value: number,
    options: NumberFormatOptions = {}
  ): string {
    const formatter = new Intl.NumberFormat(options.locale || 'en-US', {
      style: options.style || 'decimal',
      notation: options.notation,
      minimumFractionDigits: options.minimumFractionDigits,
      maximumFractionDigits: options.maximumFractionDigits ?? 2,
      useGrouping: options.useGrouping ?? true,
    });
  
    return formatter.format(value);
  }
  
  /**
   * Format percentage
   */
  export function formatPercentage(
    value: number,
    options: NumberFormatOptions = {}
  ): string {
    return formatNumber(value, {
      ...options,
      style: 'percent',
      minimumFractionDigits: options.minimumFractionDigits ?? 0,
      maximumFractionDigits: options.maximumFractionDigits ?? 1,
    });
  }
  
  /**
   * Format compact number
   */
  export function formatCompactNumber(
    value: number,
    options: NumberFormatOptions = {}
  ): string {
    if (Math.abs(value) < 1000) {
      return formatNumber(value, options);
    }
  
    return formatNumber(value, {
      ...options,
      notation: 'compact',
      maximumFractionDigits: 1,
    });
  }
  
  /**
   * Format ordinal number
   */
  export function formatOrdinal(value: number): string {
    const suffixes = ['th', 'st', 'nd', 'rd'];
    const v = value % 100;
    
    return value + (suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0]);
  }
  
  // ============================================================================
  // Currency Formatting
  // ============================================================================
  
  /**
   * Format currency
   */
  export function formatCurrency(
    amount: number,
    options: CurrencyFormatOptions = {}
  ): string {
    const formatter = new Intl.NumberFormat(options.locale || 'en-US', {
      style: 'currency',
      currency: options.currency || 'USD',
      minimumFractionDigits: options.minimumFractionDigits ?? 0,
      maximumFractionDigits: options.maximumFractionDigits ?? 2,
    });
  
    let formatted = formatter.format(amount);
  
    if (!options.showSymbol && options.showCode) {
      // Replace symbol with code
      formatted = formatted.replace(/[^0-9.,\s-]/g, '').trim();
      formatted = `${options.currency || 'USD'} ${formatted}`;
    } else if (!options.showSymbol) {
      // Remove currency symbol
      formatted = formatted.replace(/[^0-9.,\s-]/g, '').trim();
    }
  
    return formatted;
  }
  
  /**
   * Format price range
   */
  export function formatPriceRange(
    min: number,
    max: number,
    options: CurrencyFormatOptions = {}
  ): string {
    const minFormatted = formatCurrency(min, options);
    const maxFormatted = formatCurrency(max, options);
  
    if (min === max) {
      return minFormatted;
    }
  
    // Remove currency symbol from second value to avoid repetition
    const maxValue = maxFormatted.replace(/[^0-9.,\s-]/g, '').trim();
    
    return `${minFormatted} - ${maxValue}`;
  }
  
  // ============================================================================
  // String Formatting
  // ============================================================================
  
  /**
   * Format bytes
   */
  export function formatBytes(
    bytes: number,
    decimals: number = 2
  ): string {
    if (bytes === 0) return '0 Bytes';
  
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  
    const i = Math.floor(Math.log(bytes) / Math.log(k));
  
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
  
  /**
   * Format file size
   */
  export function formatFileSize(bytes: number): string {
    return formatBytes(bytes, 1);
  }
  
  /**
   * Format phone number
   */
  export function formatPhoneNumber(
    phone: string,
    countryCode: string = 'US'
  ): string {
    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, '');
  
    // Format based on country code
    switch (countryCode) {
      case 'US':
        if (cleaned.length === 10) {
          return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
        }
        if (cleaned.length === 11 && cleaned[0] === '1') {
          return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
        }
        break;
      case 'UK':
        if (cleaned.length === 11 && cleaned.startsWith('0')) {
          return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
        }
        break;
      default:
        // Generic international format
        if (cleaned.length > 10) {
          return `+${cleaned.slice(0, cleaned.length - 10)} ${cleaned.slice(-10, -7)} ${cleaned.slice(-7, -4)} ${cleaned.slice(-4)}`;
        }
    }
  
    return phone;
  }
  
  /**
   * Format credit card number
   */
  export function formatCreditCard(cardNumber: string): string {
    const cleaned = cardNumber.replace(/\s/g, '');
    const parts = cleaned.match(/.{1,4}/g) || [];
    
    return parts.join(' ');
  }
  
  /**
   * Mask sensitive data
   */
  export function maskSensitive(
    value: string,
    visibleChars: number = 4,
    maskChar: string = '*'
  ): string {
    if (value.length <= visibleChars) {
      return value;
    }
  
    const visiblePart = value.slice(-visibleChars);
    const maskedPart = maskChar.repeat(value.length - visibleChars);
    
    return maskedPart + visiblePart;
  }
  
  /**
   * Format name (Title Case)
   */
  export function formatName(name: string): string {
    return name
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  
  /**
   * Format initials
   */
  export function formatInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
  }
  
  /**
   * Truncate text
   */
  export function truncateText(
    text: string,
    maxLength: number,
    suffix: string = '...'
  ): string {
    if (text.length <= maxLength) {
      return text;
    }
  
    return text.slice(0, maxLength - suffix.length) + suffix;
  }
  
  /**
   * Format slug
   */
  export function formatSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  
  /**
   * Format hashtag
   */
  export function formatHashtag(text: string): string {
    const slug = formatSlug(text);
    return '#' + slug.replace(/-/g, '');
  }
  
  /**
   * Format URL
   */
  export function formatUrl(url: string): string {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return 'https://' + url;
    }
    return url;
  }
  
  /**
   * Format domain from URL
   */
  export function formatDomain(url: string): string {
    try {
      const u = new URL(formatUrl(url));
      return u.hostname.replace('www.', '');
    } catch {
      return url;
    }
  }
  
  // ============================================================================
  // Productivity Formatting
  // ============================================================================
  
  /**
   * Format productivity score
   */
  export function formatProductivityScore(score: number): string {
    if (score >= 80) {
      return `${score}% (Excellent)`;
    }
    if (score >= 60) {
      return `${score}% (Good)`;
    }
    if (score >= 40) {
      return `${score}% (Fair)`;
    }
    return `${score}% (Needs Improvement)`;
  }
  
  /**
   * Format task priority
   */
  export function formatPriority(priority: string): string {
    const priorities: Record<string, string> = {
      urgent: '🔴 Urgent',
      high: '🟡 High',
      medium: '🟢 Medium',
      low: '⚪ Low',
    };
  
    return priorities[priority.toLowerCase()] || priority;
  }
  
  /**
   * Format task status
   */
  export function formatTaskStatus(status: string): string {
    const statuses: Record<string, string> = {
      todo: '📝 To Do',
      in_progress: '⏳ In Progress',
      completed: '✅ Completed',
      cancelled: '❌ Cancelled',
    };
  
    return statuses[status.toLowerCase()] || status;
  }
  
  /**
   * Format session type
   */
  export function formatSessionType(type: string): string {
    const types: Record<string, string> = {
      work: '💼 Work',
      break: '☕ Break',
      meeting: '👥 Meeting',
      focus: '🎯 Focus',
      personal: '🏠 Personal',
    };
  
    return types[type.toLowerCase()] || type;
  }
  
  // ============================================================================
  // List Formatting
  // ============================================================================
  
  /**
   * Format list with Oxford comma
   */
  export function formatList(
    items: string[],
    conjunction: string = 'and'
  ): string {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return items.join(` ${conjunction} `);
  
    const lastItem = items[items.length - 1];
    const otherItems = items.slice(0, -1);
    
    return `${otherItems.join(', ')}, ${conjunction} ${lastItem}`;
  }
  
  /**
   * Format enumeration
   */
  export function formatEnumeration(
    items: string[],
    ordered: boolean = false
  ): string {
    if (ordered) {
      return items.map((item, index) => `${index + 1}. ${item}`).join('\n');
    }
    return items.map(item => `• ${item}`).join('\n');
  }
  
  // ============================================================================
  // Comparison Formatting
  // ============================================================================
  
  /**
   * Format change
   */
  export function formatChange(
    value: number,
    previousValue: number,
    options: FormatOptions = {}
  ): string {
    const change = value - previousValue;
    const changePercent = previousValue !== 0 
      ? ((change / previousValue) * 100) 
      : 0;
  
    const sign = change > 0 ? '+' : '';
    const arrow = change > 0 ? '↑' : change < 0 ? '↓' : '→';
  
    if (options.abbreviated) {
      return `${sign}${formatCompactNumber(change)} ${arrow}`;
    }
  
    return `${sign}${formatNumber(change)} (${sign}${changePercent.toFixed(1)}%) ${arrow}`;
  }
  
  /**
   * Format comparison
   */
  export function formatComparison(
    value: number,
    benchmark: number,
    options: FormatOptions = {}
  ): string {
    const difference = value - benchmark;
    const percentDiff = benchmark !== 0 
      ? ((difference / benchmark) * 100) 
      : 0;
  
    if (difference > 0) {
      return `${formatPercentage(percentDiff / 100)} above benchmark`;
    } else if (difference < 0) {
      return `${formatPercentage(Math.abs(percentDiff) / 100)} below benchmark`;
    }
    
    return 'At benchmark';
  }
  
  // ============================================================================
  // Color Formatting
  // ============================================================================
  
  /**
   * Format hex color
   */
  export function formatHexColor(color: string): string {
    const cleaned = color.replace('#', '');
    
    if (cleaned.length === 3) {
      return '#' + cleaned.split('').map(c => c + c).join('');
    }
    
    return '#' + cleaned.slice(0, 6).toUpperCase();
  }
  
  /**
   * Format RGB color
   */
  export function formatRgbColor(r: number, g: number, b: number): string {
    return `rgb(${r}, ${g}, ${b})`;
  }
  
  /**
   * Format RGBA color
   */
  export function formatRgbaColor(
    r: number,
    g: number,
    b: number,
    a: number
  ): string {
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  
  // ============================================================================
  // Export all formatters
  // ============================================================================
  
  export const formatters = {
    // Date & Time
    date: formatDate,
    relativeDate: formatRelativeDate,
    time: formatTime,
    dateTime: formatDateTime,
    duration: formatDuration,
    timeAgo: formatTimeAgo,
    countdown: formatCountdown,
    
    // Numbers
    number: formatNumber,
    percentage: formatPercentage,
    compactNumber: formatCompactNumber,
    ordinal: formatOrdinal,
    
    // Currency
    currency: formatCurrency,
    priceRange: formatPriceRange,
    
    // Strings
    bytes: formatBytes,
    fileSize: formatFileSize,
    phoneNumber: formatPhoneNumber,
    creditCard: formatCreditCard,
    maskSensitive: maskSensitive,
    name: formatName,
    initials: formatInitials,
    truncate: truncateText,
    slug: formatSlug,
    hashtag: formatHashtag,
    url: formatUrl,
    domain: formatDomain,
    
    // Productivity
    productivityScore: formatProductivityScore,
    priority: formatPriority,
    taskStatus: formatTaskStatus,
    sessionType: formatSessionType,
    
    // Lists
    list: formatList,
    enumeration: formatEnumeration,
    
    // Comparison
    change: formatChange,
    comparison: formatComparison,
    
    // Colors
    hexColor: formatHexColor,
    rgbColor: formatRgbColor,
    rgbaColor: formatRgbaColor,
  };
  
  export default formatters;