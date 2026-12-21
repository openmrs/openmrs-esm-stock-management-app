import { type StockOperationDTO } from '../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationItemDTO } from '../../core/api/types/stockOperation/StockOperationItemDTO';
import { OperationType } from '../../core/api/types/stockOperation/StockOperationType';

export function mapIssueStockLocations(stockOperation) {
  /** Since we are using requisition information to issue stock,
      please note that the locations will be inverted: the destination listed on the requisition will become the issuing location.
  */
  const { sourceUuid, sourceName, destinationUuid, destinationName } = stockOperation;
  return {
    ...stockOperation,
    sourceUuid: destinationUuid,
    sourceName: destinationName,
    destinationUuid: sourceUuid,
    destinationName: sourceName,
  };
}

export const getStockOperationLocationByOperationType = (
  operationType: OperationType,
  stockOperation?: StockOperationDTO,
) => {
  if (operationType === OperationType.STOCK_ISSUE_OPERATION_TYPE)
    return {
      sourceUuid: stockOperation?.destinationUuid ?? '',
      destinationUuid: stockOperation?.sourceUuid ?? '',
    };

  return {
    sourceUuid: stockOperation?.sourceUuid ?? '',
    destinationUuid: stockOperation?.destinationUuid ?? '',
  };
};

/**
 * A line of a stock issue made from a requisition: the requisition's line, which also records the
 * quantity and unit that were asked for. The backend saves them on the issue's new lines.
 */
export function requisitionItemToIssueItem(item: StockOperationItemDTO) {
  return {
    ...item,
    quantityRequested: item.quantity,
    quantityRequestedPackagingUOMUuid: item.stockItemPackagingUOMUuid,
  };
}
