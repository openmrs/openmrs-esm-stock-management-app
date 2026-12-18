import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, InlineLoading, ModalHeader, ModalBody, ModalFooter } from '@carbon/react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { showSnackbar } from '@openmrs/esm-framework';
import { type StockItemPackagingUOMDTO } from '../../../core/api/types/stockItem/StockItemPackagingUOM';
import { createStockItemPackagingUnit, updateStockItemPackagingUnit } from '../../stock-items.resource';
import { extractErrorMessagesFromResponse } from '../../../constants';
import ControlledNumberInput from '../../../core/components/carbon/controlled-number-input.component';
import PackagingUnitsConceptSelector from '../packaging-units-concept-selector/packaging-units-concept-selector.component';
import { createPackagingUnitSchema } from './reference-validation';
import styles from './packaging-units.scss';

interface PackagingUnitFormModalProps {
  closeModal: () => void;
  stockItemUuid: string;
  /** An already-persisted unit being edited (its UUID must exist). Null when adding. */
  unit?: StockItemPackagingUOMDTO | null;
  /** Called when the unit persisted successfully. */
  onSaved?: () => void;
}

const PackagingUnitFormModal: React.FC<PackagingUnitFormModalProps> = ({
  closeModal,
  stockItemUuid,
  unit = null,
  onSaved,
}) => {
  const { t } = useTranslation();
  // tracks the unit itself once persisted, so a retry after a create whose response
  // lost its uuid never creates the same unit a second time
  const [persistedUnitUuid, setPersistedUnitUuid] = useState<string | null>(unit?.uuid ?? null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<{ packagingUomUuid?: string; packagingUomName?: string; factor?: number | string }>({
    defaultValues: {
      packagingUomUuid: unit?.packagingUomUuid ?? undefined,
      packagingUomName: unit?.packagingUomName ?? '',
      factor: unit?.factor ?? '',
    },
    mode: 'onTouched',
    resolver: zodResolver(createPackagingUnitSchema(t)),
  });

  const {
    formState: { errors },
    handleSubmit,
  } = form;

  const handleCancel = useCallback(() => {
    // block dismissal while a save is in flight: cancelling is a discard, and the
    // in-flight request's outcome would have nowhere to land. This guard also covers
    // the header close button, which Carbon cannot disable via props.
    if (isSaving) {
      return;
    }
    closeModal();
  }, [isSaving, closeModal]);

  // handleSubmit runs the zod resolver: invalid fields populate errors (which the
  // concept selector and pack size input render) and the handler below only runs
  // on valid, schema-normalized values
  const handleSave = handleSubmit(async (values) => {
    setIsSaving(true);
    setModalError(null);

    try {
      if (!persistedUnitUuid) {
        const response = await createStockItemPackagingUnit({
          factor: values.factor,
          packagingUomUuid: values.packagingUomUuid,
          stockItemUuid,
        } as StockItemPackagingUOMDTO);
        if (!response.data?.uuid) {
          // without the new UUID the modal cannot know the unit is persisted, and
          // saving again would create it a second time — surface that instead
          throw new Error(
            t(
              'packagingUnitCreatedWithoutUuid',
              'Packaging unit saved, but its identifier was missing from the response. Close and reopen this dialog before making further changes.',
            ),
          );
        }
        setPersistedUnitUuid(response.data.uuid);
      } else if (
        unit?.uuid &&
        (Number(unit.factor) !== values.factor || unit.packagingUomUuid !== values.packagingUomUuid)
      ) {
        await updateStockItemPackagingUnit(
          {
            ...unit,
            factor: values.factor,
            packagingUomUuid: values.packagingUomUuid,
          } as StockItemPackagingUOMDTO,
          unit.uuid,
        );
      }

      showSnackbar({
        title: t('savePackingUnitTitle', 'Package Unit'),
        subtitle: t('savePackingUnitMessage', 'Package Unit saved successfully'),
        kind: 'success',
      });
      // cache invalidation is owned by the section's onSaved handler
      onSaved?.();
      closeModal();
    } catch (error) {
      setIsSaving(false);
      setModalError(extractErrorMessagesFromResponse(error).join(' '));
    }
  });

  const isCreate = !persistedUnitUuid && !unit?.uuid;

  return (
    <div className={styles.unitModal}>
      <ModalHeader closeModal={handleCancel} className={styles.productiveHeading03}>
        {isCreate
          ? t('addPackagingUnitHeading', 'Add packaging unit')
          : t('editPackagingUnitHeading', 'Edit packaging unit')}
      </ModalHeader>
      <ModalBody>
        <FormProvider {...form}>
          <div className={styles.unitModalFormArea}>
            <div className={styles.unitModalFields}>
              <PackagingUnitsConceptSelector
                row={
                  {
                    id: 'packaging-unit-modal',
                    uuid: persistedUnitUuid ?? unit?.uuid,
                    packagingUomUuid: form.watch('packagingUomUuid'),
                    packagingUomName: form.watch('packagingUomName'),
                  } as StockItemPackagingUOMDTO
                }
                controllerName="packagingUomUuid"
                name="packagingUomUuid"
                title={t('packagingUnit', 'Packaging Unit')}
                placeholder={t('filter', 'Filter...')}
                control={form.control}
                onPackageUnitChange={(concept) => {
                  form.setValue('packagingUomUuid', concept?.uuid, { shouldValidate: true });
                  form.setValue('packagingUomName', concept?.display ?? '', { shouldValidate: false });
                }}
                invalid={!!errors.packagingUomUuid}
                invalidText={errors.packagingUomUuid?.message as string}
              />
              <ControlledNumberInput
                row={{ factor: form.watch('factor') } as StockItemPackagingUOMDTO}
                controllerName="factor"
                name="factor"
                label={t('packSize', 'Pack Size')}
                min={1}
                hideSteppers
                control={form.control}
                id="packaging-unit-modal"
                invalid={!!errors.factor}
                invalidText={errors.factor?.message as string}
                onChange={(_, state) => form.setValue('factor', state.value, { shouldValidate: true })}
              />
            </div>
          </div>
        </FormProvider>

        {modalError ? (
          <div className={styles.referenceModalError} role="alert">
            {modalError}
          </div>
        ) : null}
      </ModalBody>
      <ModalFooter>
        <Button kind="secondary" onClick={handleCancel} disabled={isSaving}>
          {t('cancel', 'Cancel')}
        </Button>
        {isSaving ? (
          <InlineLoading description={t('saving', 'Saving...')} />
        ) : (
          <Button kind="primary" onClick={handleSave}>
            {isCreate
              ? t('createPackagingUnit', 'Create packaging unit')
              : t('savePackagingUnit', 'Save packaging unit')}
          </Button>
        )}
      </ModalFooter>
    </div>
  );
};

export default PackagingUnitFormModal;
