import React, { type ReactNode } from 'react';
import { ComboBox } from '@carbon/react';
import { type Control, Controller, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useStockTagLocations } from '../../../stock-lookups/stock-lookups.resource';

export interface StockItemLocationFilterProps<T> {
  onLocationIdChange?: (location: string) => void;
  title?: string;
  placeholder?: string;
  invalid?: boolean;
  invalidText?: ReactNode;

  // Control
  controllerName: string;
  name: string;
  control: Control<FieldValues, T>;
}

/** Controlled location ComboBox that supports typing to filter and clearing back to all locations. */
const StockItemLocationFilter = <T,>(props: StockItemLocationFilterProps<T>) => {
  const { t } = useTranslation();
  const { stockLocations } = useStockTagLocations();

  return (
    <Controller
      name={props.controllerName}
      control={props.control}
      render={({ field: { onChange, value, ref } }) => {
        const selectedLocation = stockLocations?.find((location) => location.id === value) ?? null;

        return (
          <ComboBox
            titleText={props.title}
            aria-label={t('location', 'Location')}
            id={props.name}
            size="md"
            items={stockLocations ?? []}
            selectedItem={selectedLocation}
            onChange={(data: { selectedItem?: fhir.Location | null }) => {
              const locationId = data?.selectedItem?.id ?? '';
              props.onLocationIdChange?.(locationId);
              onChange(locationId);
            }}
            itemToString={(item?: fhir.Location | null) => item?.name ?? ''}
            shouldFilterItem={({ item, itemToString, inputValue }) => {
              if (!inputValue || inputValue === selectedLocation?.name) {
                return true;
              }
              const label = itemToString ? itemToString(item) : item?.name ?? '';
              return label.toLowerCase().includes(inputValue.toLowerCase());
            }}
            placeholder={props.placeholder}
            ref={ref}
            invalid={props.invalid}
            invalidText={props.invalidText}
          />
        );
      }}
    />
  );
};

export default StockItemLocationFilter;
