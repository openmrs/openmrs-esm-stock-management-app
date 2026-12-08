import React from 'react';
import { Tag } from '@carbon/react';
import {
  StockOperationStatusNew,
  StockOperationStatusSubmitted,
  StockOperationStatusDispatched,
  StockOperationStatusReturned,
  StockOperationStatusCompleted,
  StockOperationStatusCancelled,
  StockOperationStatusRejected,
} from '../../core/api/types/stockOperation/StockOperationStatus';
import { useStockOperationStatusLabels } from './stock-operation-status-labels';

interface StockOperationStatusTagProps {
  status?: string | null;
}

const StockOperationStatusTag: React.FC<StockOperationStatusTagProps> = ({ status }) => {
  const labels = useStockOperationStatusLabels();

  const config = {
    [StockOperationStatusNew]: { type: 'gray' },
    [StockOperationStatusSubmitted]: { type: 'blue' },
    [StockOperationStatusDispatched]: { type: 'cyan' },
    [StockOperationStatusReturned]: { type: 'magenta' },
    [StockOperationStatusCompleted]: { type: 'green' },
    [StockOperationStatusCancelled]: { type: 'warm-gray' },
    [StockOperationStatusRejected]: { type: 'red' },
  } as const;

  if (!status) return null;

  const entry = config[status as keyof typeof config];
  return (
    <Tag type={entry?.type ?? 'gray'} size="md">
      {labels[status] ?? status}
    </Tag>
  );
};

export default StockOperationStatusTag;
