import { type TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { getReportSchema } from './report-validation-schema';

const t = ((key: string) => `translated:${key}`) as unknown as TFunction;

const messagesByField = (data: Record<string, unknown>, requiresLocation = true) => {
  const result = getReportSchema(t, requiresLocation).safeParse(data);
  expect(result.success).toBe(false);
  return Object.fromEntries(
    (result as { error: { issues: Array<{ path: Array<string>; message: string }> } }).error.issues.map((issue) => [
      issue.path[0],
      issue.message,
    ]),
  );
};

describe('getReportSchema', () => {
  it('translates the messages for a missing report, dates and location', () => {
    expect(messagesByField({})).toMatchObject({ reportName: 'translated:reportNameRequired' });
    expect(messagesByField({ reportName: 'Stock Receipt Report' })).toEqual({
      startDate: 'translated:startDateRequired',
      endDate: 'translated:endDateRequired',
      locationUuid: 'translated:locationRequired',
    });
  });

  it('translates the messages for a missing date and inventory grouping', () => {
    expect(messagesByField({ reportName: 'Stock Status Report', locationUuid: 'main-store' })).toEqual({
      date: 'translated:dateRequired',
      inventoryGroupBy: 'translated:inventoryGroupByRequired',
    });
  });

  it('does not ask for a location when the report has none', () => {
    expect(messagesByField({ reportName: 'Stock Receipt Report' }, false)).not.toHaveProperty('locationUuid');
  });
});
