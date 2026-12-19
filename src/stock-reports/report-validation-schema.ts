import dayjs from 'dayjs';
import { z } from 'zod';

export const reportSchema = z
  .object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    location: z.string().optional(),
    reportName: z.string({ required_error: 'Report Name Required' }).min(1, {
      message: 'Report Name Required',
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
          message: 'Start Date is required ',
          path: ['startDate'],
        });
      }
      if (!data.endDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'End Date is required',
          path: ['endDate'],
        });
      }
      if (data.startDate && data.endDate && dayjs(data.endDate).isBefore(data.startDate, 'day')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'End date must be on or after the start date',
          path: ['endDate'],
        });
      }
    }
    if (data.reportName === 'Stock Status Report' || data.reportName === 'Stock-Out Report') {
      if (!data.date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Date is required ',
          path: ['date'],
        });
      }
      if (!data.inventoryGroupBy) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Inventory by is required ',
          path: ['inventoryGroupBy'],
        });
      }
    }
  });

// Which reports need a location comes from the backend's report definition
export const getReportSchema = (requiresLocation: boolean) =>
  reportSchema.superRefine((data, ctx) => {
    if (requiresLocation && !data.locationUuid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Location is required',
        path: ['locationUuid'],
      });
    }
  });

export type StockReportSchema = z.infer<typeof reportSchema>;
