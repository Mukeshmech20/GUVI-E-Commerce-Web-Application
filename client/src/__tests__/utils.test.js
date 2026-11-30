import { describe, it, expect } from 'vitest';
import { money, discountPercent, plural } from '../utils/format';
import { isEmail, isPhone, isPin, passwordProblem } from '../utils/validation';

describe('format helpers', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(money(1234567)).toContain('12,34,567');
    expect(money(599)).toContain('599');
  });
  it('computes discount percentage from list and sale price', () => {
    expect(discountPercent({ price: 2000, discountPrice: 1500 })).toBe(25);
    expect(discountPercent({ price: 2000 })).toBe(0);
  });
  it('pluralises', () => {
    expect(plural(1, 'item')).toBe('1 item');
    expect(plural(3, 'item')).toBe('3 items');
  });
});

describe('validation helpers', () => {
  it('validates email, phone and PIN formats', () => {
    expect(isEmail('a@b.co')).toBe(true);
    expect(isEmail('nope')).toBe(false);
    expect(isPhone('9876543210')).toBe(true);
    expect(isPhone('1234567890')).toBe(false);
    expect(isPin('600043')).toBe(true);
    expect(isPin('6000')).toBe(false);
  });
  it('explains weak passwords', () => {
    expect(passwordProblem('short1')).toMatch(/8/);
    expect(passwordProblem('12345678')).toMatch(/letter/);
    expect(passwordProblem('abcdefgh')).toMatch(/number/);
    expect(passwordProblem('abcdefg1')).toBe('');
  });
});
