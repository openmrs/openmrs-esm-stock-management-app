import { type TFunction } from 'i18next';
import { type ZodSchema } from 'zod';
import { describe, expect, it } from 'vitest';
import { OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { getStockOperationFormSchema, getStockOperationItemFormSchema } from './validation-schema';

const t = ((key: string) => `translated:${key}`) as unknown as TFunction;

const messagesByField = (schema: ZodSchema, data: Record<string, unknown>) => {
  const result = schema.safeParse(data);
  expect(result.success).toBe(false);
  return Object.fromEntries(
    (result as { error: { issues: Array<{ path: Array<string>; message: string }> } }).error.issues.map((issue) => [
      issue.path[0],
      issue.message,
    ]),
  );
};

describe('getStockOperationFormSchema', () => {
  it('translates the messages for missing operation details', () => {
    expect(
      messagesByField(getStockOperationFormSchema(OperationType.RECEIPT_OPERATION_TYPE, t), {
        operationDate: new Date(),
        operationType: 'receipt',
        stockOperationItems: [],
      }),
    ).toEqual({
      sourceUuid: 'translated:sourceRequired',
      destinationUuid: 'translated:locationRequired',
      responsiblePersonUuid: 'translated:responsiblePersonRequired',
      stockOperationItems: 'translated:addAtLeastOneStockItem',
    });
  });

  it('translates the messages for a missing destination and reason', () => {
    expect(
      messagesByField(getStockOperationFormSchema(OperationType.TRANSFER_OUT_OPERATION_TYPE, t), {
        operationDate: new Date(),
        operationType: 'transferout',
      }),
    ).toMatchObject({ destinationUuid: 'translated:destinationRequired' });
    expect(
      messagesByField(getStockOperationFormSchema(OperationType.ADJUSTMENT_OPERATION_TYPE, t), {
        operationDate: new Date(),
        operationType: 'adjustment',
      }),
    ).toMatchObject({ reasonUuid: 'translated:reasonRequired' });
  });
});

describe('getStockOperationItemFormSchema', () => {
  it('translates the messages for a missing item and a zero adjustment', () => {
    expect(
      messagesByField(getStockOperationItemFormSchema(OperationType.ADJUSTMENT_OPERATION_TYPE, t), {
        uuid: 'line-1',
        stockItemUuid: '',
        stockItemPackagingUOMUuid: '',
        quantity: 0,
      }),
    ).toEqual({
      stockItemUuid: 'translated:required',
      stockItemPackagingUOMUuid: 'translated:required',
      quantity: 'translated:quantityCannotBeZero',
    });
  });
});
