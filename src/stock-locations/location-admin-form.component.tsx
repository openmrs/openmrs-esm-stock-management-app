import React, { useState } from 'react';
import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  FilterableMultiSelect,
  InlineNotification,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Stack,
  TextInput,
} from '@carbon/react';
import { getCoreTranslation } from '@openmrs/esm-framework';
import { useTranslation } from 'react-i18next';
import { type locationData } from '../stock-items/types';
import { useLocationTags } from './stock-locations-table.resource';

const LocationAdministrationSchema = z.object({
  name: z.string().max(255),
});

interface LocationAdministrationFormProps {
  close: () => void;
  handleCreateQuestion: (formData: locationData) => Promise<void>;
  handleDeleteBedTag?: () => void;
  headerTitle: string;
  initialData: locationData;
}

interface ErrorType {
  message: string;
}

const LocationAdministrationForm: React.FC<LocationAdministrationFormProps> = ({
  close,
  handleCreateQuestion,
  headerTitle,
  initialData,
}) => {
  const { t } = useTranslation();

  const [showErrorNotification, setShowErrorNotification] = useState(false);
  const [formStateError, setFormStateError] = useState('');

  // Location tag types
  const { locationTagList: Tags } = useLocationTags();

  const {
    handleSubmit,
    control,
    getValues,
    formState: { isDirty, isSubmitting },
  } = useForm<locationData>({
    mode: 'all',
    resolver: zodResolver(LocationAdministrationSchema),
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
    const result = LocationAdministrationSchema.safeParse(formData);
    if (result.success) {
      setShowErrorNotification(false);
      return handleCreateQuestion(payload);
    }
  };

  const onError = (error: { [key: string]: ErrorType }) => {
    setFormStateError(Object.entries(error)[0][1].message);
    setShowErrorNotification(true);
  };

  return (
    <>
      <ModalHeader closeModal={close} title={headerTitle} />
      <ModalBody hasScrollingContent>
        <form id="stock-location-form" onSubmit={handleSubmit(onSubmit, onError)}>
          <Stack gap={5}>
            <Controller
              name="name"
              control={control}
              rules={{ required: true }}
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
                  titleText={t('selectTags', 'Select tags')}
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

            {showErrorNotification && (
              <InlineNotification
                lowContrast
                title={t('error', 'Error')}
                style={{ minWidth: '100%', margin: '0rem', padding: '0rem' }}
                role="alert"
                kind="error"
                subtitle={
                  t('pleaseFillField', '{{message}}', {
                    message: formStateError,
                  }) + '.'
                }
                onClose={() => setShowErrorNotification(false)}
              />
            )}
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
