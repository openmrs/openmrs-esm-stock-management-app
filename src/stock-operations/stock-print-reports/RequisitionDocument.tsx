import { type TFunction } from 'i18next';
import { formatDisplayDate } from '../../core/utils/datetimeUtils';
import { GetHeaderSection, GetPrintTemplate } from '../../core/print/PrintTemplate';
import { getConfig } from '@openmrs/esm-framework';
import { type ConfigObject } from '../../config-schema';
import { CLOSE_PRINT_AFTER_PRINT, moduleName } from '../../constants';
import { printDocument } from '../../core/print/printUtils';
import { type StockOperationPrintData } from './StockOperationReport';

export const FormatRequisitionDocument = async (data: StockOperationPrintData, t: TFunction): Promise<string> => {
  const emptyRowCount: number = Math.max(0, 28 - (data?.items?.length ?? 0));
  const headerSection = await GetHeaderSection();
  const { printBalanceOnHand, printItemCost } = await getConfig<ConfigObject>(moduleName);
  return `
    <div>
        ${headerSection}
        <div class="heading text">
            <b>${t('requisitionAndIssueVoucherTitle', 'HMIS FORM 017: REQUISITION AND ISSUE VOUCHER')}</b>
        </div>
        <div class="heading-row text">
            <span>${t('healthUnitNameLabel', 'Name of Health Unit:')} </span>
            <b><span>${data?.organizationName ?? ''}</span></b>
        </div>
        <div class="heading-row text">
            <table style="width:99%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                    <td style="text-align: left;">
                        <span>${t('deptSectionWardDispensaryLabel', 'Dept/section/ward/dispensary:')} </span>
                        <b><span>${data?.location ?? ''}</span></b>
                    </td>
                    <td style="text-align: right;">                    
                        <span>${t('dateLabel', 'Date:')} </span>
                        <b><span>${formatDisplayDate(data?.operationDate)}</span></b>
                    </td>
                </tr>
            </table>
        </div>
        <table class="table-data" border="0" cellspacing="0" cellpadding="0">
            <tr>
                <td colspan="4" valign="top" style='border:solid black 1.0pt;height:40pt'>
                    <div class='text'><b>${t(
                      'orderedByNameAndSignatureLabel',
                      'Ordered by (Name and signature):',
                    )}</b></div>
                    <p class='text' style='margin-top: 1pt;'>${data.orderedBy ?? '&nbsp;'}</p>
                </td>
                <td colspan="4" valign="top" style='border:solid black 1.0pt;border-left:none;height:40pt'>
                    <div class='text'><b>${t(
                      'authorizedByNameAndSignatureLabel',
                      'Authorized by (Name and Signature):',
                    )}</b></div>
                    <p class='text' style='margin-top: 1pt;'>${data.authorizedBy ?? '&nbsp;'}</p>
                </td>
            </tr>            
            <tr>
                <th valign="middle" class="left"><b>${t('itemCodeNo', 'Item Code No.')}</b></th>
                <th valign="middle" class="left"><b>${t(
                  'itemDescriptionWithFormulation',
                  'Item Description (name, formulation, strength)',
                )}</b></th>
                <th valign="middle"><b>${t('balanceOnHand', 'Balance on Hand')}</b></th>
                <th valign="middle"><b>${t('quantityRequired', 'Quantity Required')}</b></th>
                <th valign="middle"><b>${t('quantityIssued', 'Quantity Issued')}</b></th>
                <th valign="middle"><b>${t('unitCost', 'Unit Cost')}</b></th>
                <th valign="middle"><b>${t('totalCost', 'Total Cost')}</b></th>
            </tr>            
            ${
              data?.items
                ? data?.items
                    .map((p) => {
                      return `
                <tr class="data-row">
                    <td valign="middle">${p.itemCode ?? ''}</td>
                    <td valign="middle">${p.itemDescription ?? ''}</td>
                    <td valign="middle" class="center">${
                      printBalanceOnHand && p.balanceOnHand != null
                        ? `${p.balanceOnHand.toLocaleString()}  ${p.balanceOnHandUoM ?? ''}`
                        : ''
                    }</td>
                    <td valign="middle" class="center">${p.quantityRequired?.toLocaleString() ?? ''} ${
                        p.quantityRequiredUoM ?? ''
                      }</td>
                    <td valign="middle" class="center">${p.quantityIssued?.toLocaleString() ?? ''} ${
                        p.quantityIssuedUoM ?? ''
                      }</td>
                    <td valign="middle" class="center">${
                      printItemCost
                        ? `${p.unitCost?.toLocaleString() ?? ''}${p.unitCostUoM ? `/${p.unitCostUoM}` : ''}`
                        : ''
                    }</td>
                    <td valign="middle" class="center">${
                      printItemCost ? `${p.totalCost?.toLocaleString() ?? ''}` : ''
                    }</td>
                </tr> 
                `;
                    })
                    .join('')
                : ''
            }
            ${
              emptyRowCount > 0
                ? Array(emptyRowCount)
                    .fill(0)
                    .map(
                      (p) => `
        <tr class="data-row">
            <td valign="middle">&nbsp;</td>
            <td valign="middle">&nbsp;</td>
            <td valign="middle" class="center">&nbsp;</td>
            <td valign="middle" class="center">&nbsp;</td>
            <td valign="middle" class="center">&nbsp;</td>
            <td valign="middle" class="center">&nbsp;</td>
            <td valign="middle" class="center">&nbsp;</td>
        </tr>`,
                    )
                    .join('')
                : ''
            }
            <tr class="footer-field">
                <td valign="middle" colspan="3">${t('issueDateLabel', 'Issue date:')}</td>
                <td valign="middle" colspan="4">${t('receiptDateLabel', 'Receipt date:')}</td>
            </tr>
            <tr class="footer-field">
                <td valign="middle" colspan="3">${t('receiverNameAndSignatureLabel', 'Name & Signature receiver:')}</td>
                <td valign="middle" colspan="4">${t('issuerNameAndSignatureLabel', 'Name & Signature issuer:')}</td>
            </tr>
        </table>
    </div>
    `;
};

export const PrintRequisitionStockOperation = async (data: StockOperationPrintData, t: TFunction) => {
  const printData = await FormatRequisitionDocument(data, t);
  printDocument(GetPrintTemplate(printData, data?.documentTitle, true, CLOSE_PRINT_AFTER_PRINT));
};
