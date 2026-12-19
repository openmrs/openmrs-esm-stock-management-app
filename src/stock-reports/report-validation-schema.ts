import { type TFunction } from 'i18next';
import { z } from 'zod';

const createReportSchema = (t: TFunction) =>
  z
    .object({
      startDate: z.coerce.date().optional(),
      endDate: z.coerce.date().optional(),
      location: z.string().optional(),
      reportName: z.string({ required_error: t('reportNameRequired', 'Report name is required') }).min(1, {
        message: t('reportNameRequired', 'Report name is required'),
      }),
      mostLeastMoving: z.string().optional(),
      stockItemUuid: z.string().optional(),
      stockItemName: z.string().optional(),
      patientUuid: z.string().optional(),
      patientName: z.string().optional(),
      locationUuid: z.string().optional(),
      childLocations: z.boolean().optional(),
      stockSourceUuid: z.string().optional(),
      stockSource: z.string().optional(),
      stockSourceDestinationUuid: z.string().optional(),
      stockSourceDestination: z.string().optional(),
      inventoryGroupBy: z.string().optional(),
      stockItemCategory: z.string().optional(),
      inventoryGroupByName: z.string().optional(),
      stockItemCategoryConceptUuid: z.string().optional(),
      reportSystemName: z.string().optional(),
      maxReorderLevelRatio: z.number().optional(),
      fullFillment: z.string().array().optional(),
      limit: z.number().optional(),
      date: z.coerce.date().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.reportName !== 'Stock Status Report' && data.reportName !== 'Stock-Out Report') {
        if (!data.startDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('startDateRequired', 'Start date is required'),
            path: ['startDate'],
          });
        }
        if (!data.endDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('endDateRequired', 'End date is required'),
            path: ['endDate'],
          });
        }
      }
      if (data.reportName === 'Stock Status Report' || data.reportName === 'Stock-Out Report') {
        if (!data.date) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('dateRequired', 'Date is required'),
            path: ['date'],
          });
        }
        if (!data.inventoryGroupBy) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('inventoryGroupByRequired', 'Inventory by is required'),
            path: ['inventoryGroupBy'],
          });
        }
      }
    });

// Which reports need a location comes from the backend's report definition
export const getReportSchema = (t: TFunction, requiresLocation: boolean) =>
  createReportSchema(t).superRefine((data, ctx) => {
    if (requiresLocation && !data.locationUuid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: t('locationRequired', 'Location is required'),
        path: ['locationUuid'],
      });
    }
  });

export type StockReportSchema = z.infer<ReturnType<typeof createReportSchema>>;
