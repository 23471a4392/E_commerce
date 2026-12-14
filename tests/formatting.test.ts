import { describe, it, expect } from 'vitest';
import { FormattingUtils } from '../shared/utils/formatting';

describe('FormattingUtils', () => {
  it('formats currencies across USD, EUR, and GBP', () => {
    expect(FormattingUtils.formatCurrency(1299.5, 'USD')).toBe('$1,299.50');
    expect(FormattingUtils.formatCurrency(49, 'EUR')).toContain('49.00');
    expect(FormattingUtils.formatCurrency(10, 'GBP')).toContain('10.00');
  });

  it('formats dates in short, medium, full styles and handles invalid dates', () => {
    expect(FormattingUtils.formatDate('not-a-date')).toBe('Invalid Date');
    expect(FormattingUtils.formatDate('2026-08-15T12:00:00Z', 'short')).toMatch(/8\/15\/26/);
    expect(FormattingUtils.formatDate('2026-08-15T12:00:00Z', 'medium')).toContain('2026');
    expect(FormattingUtils.formatDate('2026-08-15T12:00:00Z', 'full')).toContain('August');
  });

  it('formats relative timestamps across seconds, minutes, hours, days, and older', () => {
    const now = Date.now();
    expect(FormattingUtils.formatRelativeTime(new Date(now - 10_000).toISOString())).toBe('just now');
    expect(FormattingUtils.formatRelativeTime(new Date(now - 5 * 60_000).toISOString())).toBe('5m ago');
    expect(FormattingUtils.formatRelativeTime(new Date(now - 3 * 3600_000).toISOString())).toBe('3h ago');
    expect(FormattingUtils.formatRelativeTime(new Date(now - 4 * 86400_000).toISOString())).toBe('4d ago');
    expect(FormattingUtils.formatRelativeTime('2024-01-05T12:00:00Z')).toMatch(/24/);
  });

  it('slugifies titles, generates SKUs, and formats single-line addresses', () => {
    expect(FormattingUtils.slugify('  Quantum SoundPro ANC -- 2026!  ')).toBe('quantum-soundpro-anc-2026');
    expect(FormattingUtils.generateSKU('electronics', 'apex', 42)).toBe('ELE-APE-000042');
    expect(
      FormattingUtils.formatAddressSingleLine({
        street: '742 Evergreen Terrace',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94107',
        country: 'US',
      })
    ).toBe('742 Evergreen Terrace, San Francisco, CA 94107, US');
  });
});
