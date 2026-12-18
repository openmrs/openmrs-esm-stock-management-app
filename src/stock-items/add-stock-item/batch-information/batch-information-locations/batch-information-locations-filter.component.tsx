import React from 'react';
import StockItemLocationFilter, {
  type StockItemLocationFilterProps,
} from '../../../components/stock-item-location-filter/stock-item-location-filter.component';

const BatchInformationLocationsFilter = <T,>(props: StockItemLocationFilterProps<T>) => {
  return <StockItemLocationFilter {...props} />;
};

export default BatchInformationLocationsFilter;
