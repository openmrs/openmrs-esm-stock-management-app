import { type TFunction } from 'i18next';
import { getConfig } from '@openmrs/esm-framework';
import { type ConfigObject } from '../../config-schema';
import { CLOSE_PRINT_AFTER_PRINT, moduleName } from '../../constants';
import { GetHeaderSection, GetPrintTemplate } from '../../core/print/PrintTemplate';
import { printDocument } from '../../core/print/printUtils';
import { formatDisplayDate } from '../../core/utils/datetimeUtils';
import { parseStockExpiryDate } from '../expiry-date.utils';
import { type StockOperationPrintData } from './StockOperationReport';

export const FormatTransferDocument = async (data: StockOperationPrintData, t: TFunction): Promise<string> => {
  const emptyRowCount: number = Math.max(0, 25 - (data?.items?.length ?? 0));
  const headerSection = await GetHeaderSection();
  const { printItemCost } = await getConfig<ConfigObject>(moduleName);
  return `
    <div>
        ${headerSection}
        <div class="heading text center" style="text-transform: uppercase;font-size: 20pt;">
            <b>${t('inventoryTransfer', 'Inventory Transfer')}</b>
        </div>
        <div class="heading-row text">
            <span>${t('healthUnitNameLabel', 'Name of Health Unit:')} </span>
            <b><span>${data?.organizationName ?? ''}</span></b>
        </div>
        <div class="heading-row text">
            <table style="width:99%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                    <td style="text-align: left;">
                        <span>${t('transferFromLabel', 'Transfer From:')} </span>
                        <b><span>${data?.location ?? ''}</span></b>
                    </td>
                    <td style="text-align: right;">
                        <span>${t('transferNumberLabel', 'Transfer#:')} </span>
                        <b><span>${data?.operationNumber}</span></b>
                    </td>
                </tr>
            </table>
        </div>
        <div class="heading-row text">
            <table style="width:99%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                    <td style="text-align: left;">
                        <span>${t('transferToLabel', 'Transfer To:')} </span>
                        <b><span>${data?.destination ?? ''}</span></b>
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
                <th valign="middle" class="left" style="border-top:solid black 1.0pt;"><b>${t(
                  'itemCodeNo',
                  'Item Code No.',
                )}</b></th>
                <th valign="middle" class="left" style="border-top:solid black 1.0pt;"><b>${t(
                  'itemDescriptionWithFormulation',
                  'Item Description (name, formulation, strength)',
                )}</b></th>
                <th valign="middle" style="border-top:solid black 1.0pt;"><b>${t(
                  'batchNoAbbreviated',
                  'Batch No.',
                )}</b></th>
                <th valign="middle" style="border-top:solid black 1.0pt;"><b>${t('expiry', 'Expiry')}</b></th>
                <th valign="middle" style="border-top:solid black 1.0pt;"><b>${t('quantity', 'Quantity')}</b></th>
                <th valign="middle" style="border-top:solid black 1.0pt;"><b>${t('unitCost', 'Unit Cost')}</b></th>
                <th valign="middle" style="border-top:solid black 1.0pt;"><b>${t('totalCost', 'Total Cost')}</b></th>
            </tr>            
            ${
              data?.items
                ? data?.items
                    .map((p) => {
                      return `
                <tr class="data-row">
                    <td valign="middle">${p.itemCode ?? ''}</td>
                    <td valign="middle">${p.itemDescription ?? ''}</td>                    
                    <td valign="middle" class="center">${p.batchNumber ?? ''}</td>                    
                    <td valign="middle" class="center">${
                      p.expiryDate ? formatDisplayDate(parseStockExpiryDate(p.expiryDate)) : ''
                    }</td>                    
                    <td valign="middle" class="center">${p.quantityRequired?.toLocaleString() ?? ''} ${
                        p.quantityRequiredUoM ?? ''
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
                <td valign="middle" colspan="7" style="border:0;padding-top: 15pt;">
                    ${t('remarksLabel', 'Remarks:')}<br/>
                    ${data?.remarks ?? ''}
                </td>                
            </tr>   
            <tr class="footer-field">
                <td valign="middle" colspan="4" style="border:0;padding-top: 15pt;">
                    ${t('preparedByLabel', 'Prepared By:')}<br/>
                    <b>${data?.responsiblePerson ?? ''}</b>
                </td>
                <td valign="middle" colspan="3" style="border:0;padding-top: 15pt;">
                    ${t('authorizedByLabel', 'Authorized By:')}<br/>
                    &nbsp;
                </td>
            </tr>
            <tr class="footer-field">
                <td valign="middle" colspan="4" style="border:0;"><br/><br/>${t('signature', 'Signature')}</td>
                <td valign="middle" colspan="3" style="border:0;"><br/><br/>${t('signature', 'Signature')}</td>
            </tr>        
        </table>        
    </div>
    `;
};

export const PrintTransferOutStockOperation = async (data: StockOperationPrintData, t: TFunction) => {
  const printData = await FormatTransferDocument(data, t);
  printDocument(GetPrintTemplate(printData, data?.documentTitle, true, CLOSE_PRINT_AFTER_PRINT));
};
