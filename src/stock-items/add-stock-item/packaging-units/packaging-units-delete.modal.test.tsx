import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  deleteStockItemPackagingUnit,
  useStockItemPackagingUomReferences,
  voidStockItemPackagingUomReference,
} from '../../stock-items.resource';
import DeletePackagingUnitModal from './packaging-units-delete.modal';

vi.mock('../../stock-items.resource', () => ({
  deleteStockItemPackagingUnit: vi.fn(),
  useStockItemPackagingUomReferences: vi.fn().mockReturnValue({
    items: [],
    isLoading: false,
    error: null,
    mutate: vi.fn(),
  }),
  voidStockItemPackagingUomReference: vi.fn(),
}));

const mockDelete = vi.mocked(deleteStockItemPackagingUnit);
const mockUseReferences = vi.mocked(useStockItemPackagingUomReferences);
const mockVoidReference = vi.mocked(voidStockItemPackagingUomReference);

const renderModal = () => {
  render(
    <DeletePackagingUnitModal
      closeModal={vi.fn()}
      onDeleted={vi.fn()}
      row={{ uuid: 'unit-uuid', packagingUomName: 'Dose pack' } as any}
    />,
  );
};

describe('DeletePackagingUnitModal', () => {
  beforeEach(() => {
    mockDelete.mockReturnValue(new Promise(() => {}));
    mockVoidReference.mockResolvedValue({} as any);
    mockUseReferences.mockReturnValue({
      items: [],
      isLoading: false,
      error: null,
      mutate: vi.fn(),
    });
  });

  it('fires exactly one DELETE even when the confirm button is clicked twice', async () => {
    renderModal();

    const reason = screen.getByLabelText(/reason/i);
    await userEvent.type(reason, 'no longer needed');
    const yes = screen.getByRole('button', { name: /yes/i });
    await userEvent.click(yes);
    await userEvent.click(yes);
    await userEvent.click(yes);

    await waitFor(() => expect(mockDelete).toHaveBeenCalledTimes(1));
    // both footer buttons are disabled while the request is in flight
    expect(yes).toBeDisabled();
    expect(screen.getByRole('button', { name: /no/i })).toBeDisabled();
  });

  it('warns that active references will be voided', () => {
    mockUseReferences.mockReturnValue({
      items: [
        { uuid: 'reference-a', referenceCode: 'CODE-A', voided: false },
        { uuid: 'reference-b', referenceCode: 'CODE-B', voided: false },
      ],
      isLoading: false,
      error: null,
      mutate: vi.fn(),
    } as any);

    renderModal();

    expect(screen.getByText(/2 active reference code/i)).toBeInTheDocument();
  });

  it('voids the unit’s active references before deleting the unit', async () => {
    mockUseReferences.mockReturnValue({
      items: [
        { uuid: 'reference-a', referenceCode: 'CODE-A', voided: false },
        { uuid: 'reference-b', referenceCode: 'CODE-B', voided: false },
      ],
      isLoading: false,
      error: null,
      mutate: vi.fn(),
    } as any);

    renderModal();

    await userEvent.type(screen.getByLabelText(/reason/i), 'no longer needed');
    await userEvent.click(screen.getByRole('button', { name: /yes/i }));

    await waitFor(() => expect(mockVoidReference).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledTimes(1));
  });

  it('aborts the delete when a reference void fails, leaving the unit intact', async () => {
    mockUseReferences.mockReturnValue({
      items: [{ uuid: 'reference-a', referenceCode: 'CODE-A', voided: false }],
      isLoading: false,
      error: null,
      mutate: vi.fn(),
    } as any);
    mockVoidReference.mockRejectedValue({
      responseBody: { error: { message: 'Unable to void reference' } },
    });

    renderModal();

    await userEvent.type(screen.getByLabelText(/reason/i), 'no longer needed');
    await userEvent.click(screen.getByRole('button', { name: /yes/i }));

    await waitFor(() => expect(mockVoidReference).toHaveBeenCalledTimes(1));
    // the delete must not fire while the references still hold their codes
    expect(mockDelete).not.toHaveBeenCalled();
    // the modal re-enables the controls so the failure can be retried
    await waitFor(() => expect(screen.getByRole('button', { name: /yes/i })).toBeEnabled());
  });

  it('deletes without voiding anything when the unit has no references', async () => {
    renderModal();

    await userEvent.type(screen.getByLabelText(/reason/i), 'no longer needed');
    await userEvent.click(screen.getByRole('button', { name: /yes/i }));

    await waitFor(() => expect(mockDelete).toHaveBeenCalledTimes(1));
    expect(mockVoidReference).not.toHaveBeenCalled();
  });
});
