import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openmrsFetch } from '@openmrs/esm-framework';
import { type UserRoleScope } from '../core/api/types/identity/UserRoleScope';
import { createOrUpdateUserRoleScope } from './stock-user-role-scopes.resource';

// Each zone with its UTC offset in December 2026, as getTimezoneOffset reports it
describe.each([
  ['UTC', 0],
  ['Africa/Nairobi', -180],
  ['America/New_York', 300],
  ['Pacific/Auckland', -780],
])('createOrUpdateUserRoleScope in %s', (timeZone, offset) => {
  const originalTimeZone = process.env.TZ;

  beforeEach(() => {
    process.env.TZ = timeZone;
    expect(new Date(2026, 11, 3).getTimezoneOffset()).toBe(offset);
    vi.mocked(openmrsFetch).mockResolvedValue({} as never);
  });

  afterEach(() => {
    if (originalTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimeZone;
    }
  });

  const sentBody = () => vi.mocked(openmrsFetch).mock.lastCall[1].body as UserRoleScope;

  it('sends the active dates picked in the form as calendar days', () => {
    createOrUpdateUserRoleScope({
      activeFrom: new Date(2026, 11, 3),
      activeTo: new Date(2026, 11, 5),
    } as UserRoleScope);

    expect(sentBody()).toEqual(expect.objectContaining({ activeFrom: '2026-12-03', activeTo: '2026-12-05' }));
  });

  it('keeps the calendar days of a saved scope when it is saved again', () => {
    createOrUpdateUserRoleScope({
      activeFrom: '2026-12-03T00:00:00.000+0000',
      activeTo: '2026-12-05T00:00:00.000+0000',
    } as unknown as UserRoleScope);

    expect(sentBody()).toEqual(expect.objectContaining({ activeFrom: '2026-12-03', activeTo: '2026-12-05' }));
  });

  it('leaves the dates of a permanent scope unset', () => {
    createOrUpdateUserRoleScope({ permanent: true } as UserRoleScope);

    expect(sentBody().activeFrom).toBeUndefined();
    expect(sentBody().activeTo).toBeUndefined();
  });
});
