import { describe, expect, it } from 'vitest';
import { ValidationUtils } from '../shared/utils/validation';

describe('ValidationUtils', () => {
  it('validates email addresses accurately', () => {
    expect(ValidationUtils.isValidEmail('customer@example.com')).toBe(true);
    expect(ValidationUtils.isValidEmail('first.last+tag@sub.domain.co.uk')).toBe(true);
    expect(ValidationUtils.isValidEmail('missing-at-sign.com')).toBe(false);
    expect(ValidationUtils.isValidEmail('user@.com')).toBe(false);
    expect(ValidationUtils.isValidEmail('user@domain')).toBe(false);
    expect(ValidationUtils.isValidEmail('')).toBe(false);
  });

  it('validates phone numbers across standard formats', () => {
    expect(ValidationUtils.isValidPhone('+1 (415) 555-0199')).toBe(true);
    expect(ValidationUtils.isValidPhone('415-555-0199')).toBe(true);
    expect(ValidationUtils.isValidPhone('+442079460958')).toBe(true);
    expect(ValidationUtils.isValidPhone('123')).toBe(false);
    expect(ValidationUtils.isValidPhone('abc-def-ghij')).toBe(false);
  });

  it('verifies credit card numbers using Luhn checksum and detects card brands', () => {
    // Valid test numbers (Visa, Mastercard, Amex, Discover)
    expect(ValidationUtils.isValidLuhnCreditCard('4111 1111 1111 1111')).toBe(true);
    expect(ValidationUtils.isValidLuhnCreditCard('5500 0000 0000 0004')).toBe(true);
    expect(ValidationUtils.isValidLuhnCreditCard('378282246310005')).toBe(true);
    expect(ValidationUtils.isValidLuhnCreditCard('6011111111111117')).toBe(true);

    // Invalid Luhn / malformed
    expect(ValidationUtils.isValidLuhnCreditCard('4111 1111 1111 1112')).toBe(false);
    expect(ValidationUtils.isValidLuhnCreditCard('1234')).toBe(false);
    expect(ValidationUtils.isValidLuhnCreditCard('')).toBe(false);

    // Brand detection
    expect(ValidationUtils.detectCardBrand('4111111111111111')).toBe('visa');
    expect(ValidationUtils.detectCardBrand('5105105105105100')).toBe('mastercard');
    expect(ValidationUtils.detectCardBrand('340000000000009')).toBe('amex');
    expect(ValidationUtils.detectCardBrand('6011111111111117')).toBe('discover');
    expect(ValidationUtils.detectCardBrand('9999999999999999')).toBe('unknown');
  });

  it('validates postal codes by country and handles fallback format', () => {
    expect(ValidationUtils.isValidPostalCode('94105', 'US')).toBe(true);
    expect(ValidationUtils.isValidPostalCode('94105-1234', 'US')).toBe(true);
    expect(ValidationUtils.isValidPostalCode('9410', 'US')).toBe(false);

    expect(ValidationUtils.isValidPostalCode('M5V 3L9', 'CA')).toBe(true);
    expect(ValidationUtils.isValidPostalCode('12345', 'CA')).toBe(false);

    expect(ValidationUtils.isValidPostalCode('SW1A 1AA', 'UK')).toBe(true);
    expect(ValidationUtils.isValidPostalCode('EC1A 1BB', 'GB')).toBe(true);

    expect(ValidationUtils.isValidPostalCode('560001', 'IN')).toBe(true);
    expect(ValidationUtils.isValidPostalCode('12', 'IN')).toBe(false);
  });

  it('escapes potentially dangerous HTML entities in strings', () => {
    const dirty = `<script>alert("xss" & 'test'/)</script>`;
    const clean = ValidationUtils.sanitizeString(dirty);
    expect(clean).not.toContain('<');
    expect(clean).not.toContain('>');
    expect(clean).toContain('&lt;script&gt;');
    expect(clean).toContain('&amp;');
    expect(clean).toContain('&quot;');
  });
});
