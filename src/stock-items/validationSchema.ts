import { type TFunction } from 'i18next';
import { z } from 'zod';

const nullableString = z.string().max(255).nullish();

// A cleared number input gives '', which z.coerce.number() would turn into 0, so treat it as unset.
// Not z.preprocess: in zod 3.22 it skips its schema once an earlier field in the object has failed.
const optionalNonNegativeNumber = (message: string) =>
  z
    .any()
    .transform((value) => (value === '' ? null : value))
    .pipe(z.coerce.number().min(0, { message }).nullish());

// Stock item details
export const createStockItemDetailsSchema = (t: TFunction) =>
  z
    .object({
      isDrug: z.boolean({ required_error: t('selectItemType', 'Please select an item type') }),
      drugUuid: z.string().nullish(),
      drugName: z.string().nullish(),
      commonName: nullableString,
      acronym: nullableString,
      hasExpiration: z.boolean({
        required_error: t('indicateWhetherItemExpires', 'Please indicate whether the item expires'),
      }),
      expiryNotice: z.coerce.number().nullish(),
      uuid: z.string().nullish(),
      conceptUuid: z.string().nullish(),
      conceptName: z.string().nullish(),
      preferredVendorUuid: z.string().nullish(),
      preferredVendorName: z.string().nullish(),
      purchasePrice: optionalNonNegativeNumber(t('purchasePriceNotNegative', 'Purchase price cannot be negative')),
      purchasePriceUoMUuid: z.string().nullish(),
      purchasePriceUoMName: z.string().nullish(),
      categoryUuid: z.string().nullish(),
      categoryName: z.string().nullish(),
      dispensingUnitUuid: z.string().nullish(),
      dispensingUnitName: z.string().nullish(),
      dispensingUnitPackagingUoMUuid: z.string().nullish(),
      dispensingUnitPackagingUoMName: z.string().nullish(),
      defaultStockOperationsUoMUuid: z.string().nullish(),
      defaultStockOperationsUoMName: z.string().nullish(),
      reorderLevel: optionalNonNegativeNumber(t('reorderLevelNotNegative', 'Reorder level cannot be negative')),
      reorderLevelUoMUuid: z.string().nullish(),
      reorderLevelUoMName: z.string().nullish(),
      dateCreated: z.coerce.date().nullish(),
      creatorGivenName: z.string().nullish(),
      creatorFamilyName: z.string().nullish(),
      voided: z.boolean().nullish(),
    })
    .refine(
      ({ isDrug, drugUuid }) => {
        return isDrug ? !!drugUuid : true;
      },
      {
        message: t('drugRequired', 'Drug required'),
        path: ['drugUuid'],
      },
    )
    .refine(
      ({ isDrug, conceptUuid }) => {
        return isDrug ? true : !!conceptUuid;
      },
      {
        message: t('conceptRequired', 'Item required'),
        path: ['conceptUuid'],
      },
    )
    .refine(
      ({ isDrug, dispensingUnitUuid }) => {
        return isDrug ? !!dispensingUnitUuid : true;
      },
      {
        message: t('dispensingUnitRequired', 'Dispensing unit required'),
        path: ['dispensingUnitUuid'],
      },
    )
    .refine(
      ({ hasExpiration, expiryNotice }) => {
        return hasExpiration ? expiryNotice != null : true;
      },
      {
        message: t('expiryNoticeRequired', 'Expiry notice required'),
        path: ['expiryNotice'],
      },
    )
    .refine(
      ({ purchasePrice, purchasePriceUoMUuid }) => {
        return purchasePrice != null && purchasePrice > 0 ? !!purchasePriceUoMUuid : true;
      },
      {
        message: t('purchasePriceUoMRequired', 'Purchase price packaging unit is required when purchase price is set'),
        path: ['purchasePriceUoMUuid'],
      },
    )
    .refine(
      ({ reorderLevel, reorderLevelUoMUuid }) => {
        return reorderLevel != null ? !!reorderLevelUoMUuid : true;
      },
      {
        message: t('reorderLevelUoMRequired', 'Reorder level packaging unit is required when reorder level is set'),
        path: ['reorderLevelUoMUuid'],
      },
    );

export type StockItemFormData = z.infer<ReturnType<typeof createStockItemDetailsSchema>>;
