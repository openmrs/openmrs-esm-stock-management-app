import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getConfig } from '@openmrs/esm-framework';
import { FormatGoodsReceivedDocument } from './GoodsReceivedNote';
import { FormatRequisitionDocument } from './RequisitionDocument';
import { type StockOperationPrintData } from './StockOperationReport';
import { FormatTransferDocument } from './StockTransferDocument';

// Stands in for a translation into another language, so any label that skips t() is still in English.
const translatedT = ((key: string) => `[${key}]`) as any;

const data: StockOperationPrintData = {
  operationNumber: 'OP-1',
  items: [{ itemCode: 'PCM', itemDescription: 'Paracetamol', quantityRequired: 10 }],
};

const englishLabels = [
  'Goods Received Note',
  'Inventory Transfer',
  'REQUISITION AND ISSUE VOUCHER',
  'Name of Health Unit',
  'Delivered To',
  'Received From',
  'Transfer From',
  'Transfer To',
  'Item Code No.',
  'Item Description',
  'Batch No.',
  'Expiry',
  'Quantity',
  'Purchase Price',
  'Balance on Hand',
  'Unit Cost',
  'Total Cost',
  'Remarks',
  'Received By',
  'Checked By',
  'Prepared By',
  'Authorized By',
  'Ordered by',
  'Issue date',
  'Receipt date',
  'Signature',
];

describe('printed stock operation documents', () => {
  beforeEach(() => {
    vi.mocked(getConfig).mockResolvedValue({ printItemCost: false, printBalanceOnHand: false });
  });

  it.each([
    ['goods received note', FormatGoodsReceivedDocument, 'goodsReceivedNote'],
    ['requisition and issue voucher', FormatRequisitionDocument, 'requisitionAndIssueVoucherTitle'],
    ['transfer document', FormatTransferDocument, 'inventoryTransfer'],
  ])('translates every label on the %s', async (_name, format, titleKey) => {
    const html = await format(data, translatedT);

    expect(html).toContain(`[${titleKey}]`);
    expect(html).toContain('Paracetamol');
    // Key names such as "orderedByNameAndSignatureLabel" contain English words, so leave them out of the check.
    const untranslatedText = html.replace(/\[[A-Za-z]+\]/g, '');
    englishLabels.forEach((label) => expect(untranslatedText).not.toContain(label));
  });
});
