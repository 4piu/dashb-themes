// Metric value parsing and formatting shared by the built-in themes.

export type FormattedValue = {
  digits: string;
  unit?: string;
  unitBank?: string[];
};

export function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function arrayValue(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => numberValue(item))
    .filter((item): item is number => item !== null);
}

export function clampPercent(value: number | null): number | null {
  if (value === null) {
    return null;
  }
  return Math.max(0, Math.min(100, value));
}

export function integerValue(value: number | null, unit = '', minDigits = 0): FormattedValue {
  if (value === null) {
    return { digits: '-'.repeat(Math.max(3, minDigits)), unit };
  }
  return {
    digits: String(Math.round(value)).padStart(minDigits, '0'),
    unit,
  };
}

export function bytesValue(value: number | null): FormattedValue {
  if (value === null) {
    return { digits: '---', unitBank: ['MB', 'GB'] };
  }
  const gb = value / 1024 / 1024 / 1024;
  if (gb >= 1) {
    return { digits: gb.toFixed(1), unit: 'GB', unitBank: ['MB', 'GB'] };
  }
  return {
    digits: String(Math.round(value / 1024 / 1024)),
    unit: 'MB',
    unitBank: ['MB', 'GB'],
  };
}

export function rateValue(value: number | null): FormattedValue {
  if (value === null) {
    return { digits: '---', unitBank: ['KB/s', 'MB/s', 'GB/s'] };
  }
  const abs = Math.abs(value);
  if (abs >= 1024 * 1024 * 1024) {
    return {
      digits: (value / 1024 / 1024 / 1024).toFixed(1),
      unit: 'GB/s',
      unitBank: ['KB/s', 'MB/s', 'GB/s'],
    };
  }
  if (abs >= 1024 * 1024) {
    return {
      digits: (value / 1024 / 1024).toFixed(1),
      unit: 'MB/s',
      unitBank: ['KB/s', 'MB/s', 'GB/s'],
    };
  }
  return {
    digits: String(Math.round(value / 1024)),
    unit: 'KB/s',
    unitBank: ['KB/s', 'MB/s', 'GB/s'],
  };
}
