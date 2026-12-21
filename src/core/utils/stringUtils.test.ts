import { describe, expect, it } from 'vitest';
import { formatPersonName } from './stringUtils';

describe('formatPersonName', () => {
  it('puts the given name first, as the rest of O3 does', () => {
    expect(formatPersonName('Super', 'User')).toBe('Super User');
  });

  it('leaves out a missing part without extra spaces', () => {
    expect(formatPersonName('Super', null)).toBe('Super');
    expect(formatPersonName(undefined, ' User ')).toBe('User');
    expect(formatPersonName(null, undefined)).toBe('');
  });
});
