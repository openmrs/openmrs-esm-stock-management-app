import React, { useMemo } from 'react';
import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, FilterableMultiSelect, ModalBody, ModalFooter, ModalHeader, Stack, TextInput } from '@carbon/react';
import { getCoreTranslation } from '@openmrs/esm-framework';
import { useTranslation } from 'react-i18next';
import { type locationData } from '../stock-items/types';
import { useLocationTags } from './stock-locations-table.resource';

interface LocationAdministrationFormProps {
  close: () => void;
  handleCreateQuestion: (formData: locationData) => Promise<void>;
  handleDeleteBedTag?: () => void;
  headerTitle: string;
  initialData: locationData;
}

const LocationAdministrationForm: React.FC<LocationAdministrationFormProps> = ({
  close,
  handleCreateQuestion,
  headerTitle,
  initialData,
}) => {
  const { t } = useTranslation();

  const locationSchema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(1, t('locationNameRequired', 'Location name is required')).max(255),
      }),
    [t],
  );

  // Location tag types
  const { locationTagList: Tags } = useLocationTags();

  const {
    handleSubmit,
    control,
    getValues,
    formState: { isDirty, isSubmitting },
  } = useForm<locationData>({
    mode: 'all',
    resolver: zodResolver(locationSchema),
    defaultValues: {
      name: initialData.name || '',
      tags: initialData.tags || [],
    },
  });

  const onSubmit = (formData: locationData) => {
    const formDataFormSubmission = getValues();
    const locationTagsUuid = formDataFormSubmission?.tags?.['selectedItems']?.map((tag) => tag.uuid) ?? [];

    const payload = {
      name: formDataFormSubmission.name,
      tags: locationTagsUuid,
    };
    const result = locationSchema.safeParse(formData);
    if (result.success) {
      return handleCreateQuestion(payload);
    }
  };

  return (
    <>
      <ModalHeader closeModal={close} title={headerTitle} />
      <ModalBody hasScrollingContent>
        <form id="stock-location-form" onSubmit={handleSubmit(onSubmit)}>
          <Stack gap={5}>
            <Controller
              name="name"
              control={control}
              render={({ field, fieldState }) => (
                <TextInput
                  id="location"
                  labelText={t('locationName', 'Location name')}
                  placeholder={t('locationPlaceholder', 'Add a location')}
                  invalid={!!fieldState.error}
                  invalidText={fieldState.error?.message}
                  {...field}
                />
              )}
            />
            <Controller
              name="tags"
              control={control}
              render={({ field }) => (
                <FilterableMultiSelect
                  id="tag"
                  autoAlign
                  titleText={t('optionalFieldLabel', '{{label}} (optional)', { label: t('selectTags', 'Select tags') })}
                  helperText={t('selectTagsHelper', 'Select one or more tags for this location')}
                  items={Tags ?? []}
                  {...field}
                  itemToString={(item) => {
                    if (item && typeof item === 'object' && 'display' in item) {
                      return (item as { display: string }).display;
                    }
                    return '';
                  }}
                  selectionFeedback="top-after-reopen"
                />
              )}
            />
          </Stack>
        </form>
      </ModalBody>
      <ModalFooter>
        <Button onClick={close} kind="secondary">
          {getCoreTranslation('cancel')}
        </Button>
        <Button disabled={!isDirty || isSubmitting} type="submit" form="stock-location-form">
          <span>{t('save', 'Save')}</span>
        </Button>
      </ModalFooter>
    </>
  );
};

export default LocationAdministrationForm;
