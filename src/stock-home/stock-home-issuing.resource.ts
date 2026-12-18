import {
  StockOperationStatusDispatched,
  StockOperationStatusNew,
  StockOperationStatusReturned,
  StockOperationStatusSubmitted,
} from '../core/api/types/stockOperation/StockOperationStatus';
import { OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { type StockOperationFilter } from '../stock-operations/stock-operations.resource';
import { useStockOperationsByType } from './stock-home-operations.resource';

// A stock issue is still in progress until it's completed, cancelled or rejected. A dispatched issue
// hasn't been received yet.
const OPEN_STOCK_OPERATION_STATUSES = [
  StockOperationStatusNew,
  StockOperationStatusSubmitted,
  StockOperationStatusDispatched,
  StockOperationStatusReturned,
].join(',');

export function useStockIssuing(filter: StockOperationFilter) {
  return useStockOperationsByType(filter, OperationType.STOCK_ISSUE_OPERATION_TYPE, OPEN_STOCK_OPERATION_STATUSES);
}
