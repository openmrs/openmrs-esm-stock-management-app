import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ModalHeader, ModalBody, ModalFooter, TextArea } from '@carbon/react';
import { showSnackbar } from '@openmrs/esm-framework';
import { type StockItemPackagingUOMDTO } from '../../../core/api/types/stockItem/StockItemPackagingUOM';
import {
  deleteStockItemPackagingUnit,
  useStockItemPackagingUomReferences,
  voidStockItemPackagingUomReference,
} from '../../stock-items.resource';
import styles from '../packaging-units/packaging-units.scss';

interface DeletePackagingUnitModalProps {
  row?: StockItemPackagingUOMDTO;
  closeModal: () => void;
  /** Called after the unit was deleted, so list owners can refresh their data. */
  onDeleted?: () => void;
}

const DeletePackagingUnitModal: React.FC<DeletePackagingUnitModalProps> = ({ row, closeModal, onDeleted }) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // deleting the unit voids it only, which would leave its active source references
  // holding their codes forever — a re-added unit could then never reuse the same
  // source/code pair, and no UI could free it. The references are therefore voided
  // (freeing their codes) as part of the delete.
  const {
    items: activeReferences,
    isLoading: isLoadingReferences,
    error: referencesError,
  } = useStockItemPackagingUomReferences({
    stockItemPackagingUomUuid: row?.uuid,
  });

  const handleReasonChange = (e) => {
    setReason(e.target.value);
  };

  const handleCancel = () => {
    // block dismissal while the delete is in flight. This guard also covers the
    // header close button, which Carbon cannot disable via props.
    if (isDeleting) {
      return;
    }
    closeModal();
  };

  const handleDelete = (e) => {
    e.preventDefault();
    if (isDeleting) {
      return;
    }
    setIsDeleting(true);
    const cascadeReason = t('deletePackagingUnitReferenceCascadeReason', 'Packaging unit removed from the stock item');
    // void the references first: if any void fails, the delete is aborted and the
    // unit stays intact together with all of its references
    void Promise.all(
      activeReferences.map((reference) => voidStockItemPackagingUomReference(reference.uuid, cascadeReason)),
    )
      .then(() => deleteStockItemPackagingUnit(row.uuid, reason))
      .then(
        () => {
          onDeleted?.();
          closeModal();
          showSnackbar({
            isLowContrast: true,
            title: t('deletePackingItem', 'Delete packing item'),
            kind: 'success',
            subtitle: t('deletePackagingUnitMessage', 'Stock item packing unit deleted successfully'),
          });
        },
        (error) => {
          setIsDeleting(false);
          showSnackbar({
            title: t('deletePackingUnitErrorTitle', 'Error Deleting a stock item packing unit'),
            kind: 'error',
            isLowContrast: true,
            subtitle: error?.message,
          });
        },
      );
  };

  return (
    <div>
      <ModalHeader closeModal={handleCancel} className={styles.productiveHeading03}>
        {t('removePackagingUnit', 'Remove Packaging Unit')}?
      </ModalHeader>
      <ModalBody>
        <span>
          {t(
            'removePackagingUnitConfirmation',
            'Would you really like to remove the packaging unit {{name}} from the stock item?',
            {
              name: row?.packagingUomName,
            },
          )}
        </span>
        {activeReferences.length > 0 ? (
          <span className={styles.deleteCascadeNote}>
            {t(
              'deletePackagingUnitCascadeNote',
              'Its {{count}} active reference code(s) will also be voided, freeing their codes for reuse.',
              {
                count: activeReferences.length,
              },
            )}
          </span>
        ) : null}
        <TextArea
          id="reason"
          labelText={t('reasonLabel', 'Please explain the reason:')}
          onChange={handleReasonChange}
          maxLength={500}
          placeholder={t('reasonPlaceholder', 'Enter reason here')}
        />
      </ModalBody>
      <ModalFooter>
        <Button kind="secondary" onClick={handleCancel} disabled={isDeleting}>
          {t('no', 'No')}
        </Button>
        <Button
          kind="danger"
          type="submit"
          onClick={handleDelete}
          disabled={reason.length < 1 || isDeleting || isLoadingReferences || !!referencesError}
        >
          {t('yes', 'Yes')}
        </Button>
      </ModalFooter>
    </div>
  );
};

export default DeletePackagingUnitModal;
