import { type TFunction } from 'i18next';
import { z } from 'zod';

/**
 * Client-side limits for stock item packaging UOM references. The backend remains the
 * final authority — these only prevent requests that cannot succeed:
 * - the code column is VARCHAR(255), but the server must still be able to append its
 *   " (voided N)" suffix when freeing the code, so 235 is the longest saveable code;
 * - void_reason is refused above 250 characters with a 400 by the resource.
 */
export const REFERENCE_CODE_MAX_LENGTH = 235;
export const REFERENCE_NAME_MAX_LENGTH = 255;
export const REFERENCE_DESCRIPTION_MAX_LENGTH = 1024;
export const VOID_REASON_MAX_LENGTH = 250;

export const createPackagingUomReferenceSchema = (t: TFunction) =>
  z.object({
    stockSourceUuid: z.string().min(1, t('stockSourceRequired', 'Stock source is required')),
    referenceCode: z
      .string()
      .trim()
      .min(1, t('referenceCodeRequired', 'Stock reference code is required'))
      .max(
        REFERENCE_CODE_MAX_LENGTH,
        t('referenceCodeMaxLength', 'Stock reference code may contain at most 235 characters'),
      ),
    name: z
      .string()
      .trim()
      .max(REFERENCE_NAME_MAX_LENGTH, t('referenceNameMaxLength', 'Name may contain at most 255 characters'))
      .nullish()
      .transform((value) => (value ? value : null)),
    description: z
      .string()
      .trim()
      .max(
        REFERENCE_DESCRIPTION_MAX_LENGTH,
        t('referenceDescriptionMaxLength', 'Description may contain at most 1024 characters'),
      )
      .nullish()
      .transform((value) => (value ? value : null)),
  });

export type PackagingUomReferenceFormData = z.infer<ReturnType<typeof createPackagingUomReferenceSchema>>;

export const createVoidReferenceReasonSchema = (t: TFunction) =>
  z.object({
    reason: z
      .string()
      .trim()
      .min(1, t('voidReasonRequired', 'A reason is required'))
      .max(VOID_REASON_MAX_LENGTH, t('voidReasonMaxLength', 'Reason may contain at most 250 characters')),
  });

export type VoidReferenceReasonFormData = z.infer<ReturnType<typeof createVoidReferenceReasonSchema>>;

/**
 * Client-side packaging unit fields, mirroring the backend UOM create/update contract.
 * The factor is a decimal: units such as a 1.5-dozen pack are legal, so no integer check.
 */
export const createPackagingUnitSchema = (t: TFunction) =>
  z.object({
    packagingUomUuid: z.string().min(1, t('packagingUnitRequired', 'Packaging unit is required')),
    factor: z.coerce
      .number({ invalid_type_error: t('packSizeRequired', 'Pack size is required') })
      .positive(t('packSizeMustBePositive', 'Pack size must be greater than zero')),
  });

export type PackagingUnitFormData = z.infer<ReturnType<typeof createPackagingUnitSchema>>;
