import { type TFunction } from 'i18next';
import { z } from 'zod';

const required = (message: string) => z.string({ required_error: message }).trim().min(1, message);

const positiveNumber = (message: string) =>
  z.number({ required_error: message, invalid_type_error: message }).positive({ message });

export const createStockRuleSchema = (t: TFunction) => {
  const fieldsSchema = z.object({
    locationUuid: required(t('ruleLocationRequired', 'Location is required')),
    name: required(t('ruleNameRequired', 'Rule name is required')),
    stockItemPackagingUOMUuid: required(t('quantityUnitRequired', 'Quantity unit is required')),
    quantity: positiveNumber(t('quantityThresholdPositive', 'Enter a quantity threshold greater than 0')),
    alertRole: z.string().nullish(),
    mailRole: z.string().nullish(),
    evaluationFrequency: positiveNumber(t('evaluationFrequencyPositive', 'Enter a frequency check greater than 0')),
    actionFrequency: positiveNumber(t('actionFrequencyPositive', 'Enter a notification frequency greater than 0')),
  });

  const roleSchema = z
    .object({
      alertRole: z.string().nullish(),
      mailRole: z.string().nullish(),
    })
    .refine((rule) => !!rule.alertRole?.trim() || !!rule.mailRole?.trim(), {
      message: t('notificationRoleRequired', 'Choose an alert role, a mail role or both'),
      path: ['alertRole'],
    });

  return { fieldsSchema, roleSchema };
};

type StockRuleSchema = ReturnType<typeof createStockRuleSchema>;
type StockRuleFields = z.infer<StockRuleSchema['fieldsSchema']>;

export type StockRuleFieldErrors = Partial<Record<keyof StockRuleFields, string>>;

export const getStockRuleFieldErrors = (schema: StockRuleSchema, values: unknown): StockRuleFieldErrors => {
  const issues: z.ZodIssue[] = [];

  const fieldsResult = schema.fieldsSchema.safeParse(values);
  if (!fieldsResult.success) {
    issues.push(...(fieldsResult as z.SafeParseError<unknown>).error.issues);
  }

  const roleResult = schema.roleSchema.safeParse(values);
  if (!roleResult.success) {
    issues.push(...(roleResult as z.SafeParseError<unknown>).error.issues);
  }

  return issues.reduce<StockRuleFieldErrors>((errors, issue) => {
    const field = issue.path[0] as keyof StockRuleFieldErrors;
    return errors[field] ? errors : { ...errors, [field]: issue.message };
  }, {});
};
