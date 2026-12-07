import {
  StockOperationStatusDispatched,
  StockOperationStatusNew,
  StockOperationStatusReturned,
  StockOperationStatusSubmitted,
} from '../core/api/types/stockOperation/StockOperationStatus';
import { OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { type StockOperationFilter } from '../stock-operations/stock-operations.resource';
import { useStockOperationsByType } from './stock-home-operations.resource';

const OPEN_STOCK_OPERATION_STATUSES = [
  StockOperationStatusNew,
  StockOperationStatusSubmitted,
  StockOperationStatusDispatched,
  StockOperationStatusReturned,
].join(',');

// A stock issue is still in progress until it's completed, cancelled or rejected. A dispatched issue
// hasn't been received yet.
const IN_PROGRESS_STATUSES = ['NEW', 'SUBMITTED', 'RETURNED', 'DISPATCHED'];

export function useStockIssuing(filter: StockOperationFilter) {
  return useStockOperationsByType(filter, OperationType.STOCK_ISSUE_OPERATION_TYPE, OPEN_STOCK_OPERATION_STATUSES);
}
