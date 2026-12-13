import { Type } from '@openmrs/esm-framework';
export const configSchema = {
  autoPopulateResponsiblePerson: {
    _type: Type.Boolean,
    _default: false,
    _description: 'Auto-populate responsible person in stock operations with the currently logged-in user',
  },
  dispensingUnitsUUID: {
    _type: Type.ConceptUuid,
    _description: 'UUID for the stock dispensing units',
    _default: '162402AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  },
  enablePrintButton: {
    _type: Type.Boolean,
    _default: true,
    _description: 'Enable or disable the print button in the stock management UI',
  },
  expiredStockReasonUUIDs: {
    _type: Type.Array,
    _elements: {
      _type: Type.UUID,
    },
    _default: ['5b3a9913-7f22-4ef0-ad07-77e5200c5304'],
    _description:
      'The UUIDs of the "reason for stock adjustment" concepts that mean stock was disposed of because it expired. Used to categorise the Disposed stock tile. When any are set, reasons are matched by UUID (locale-independent); when empty, they are matched by name',
  },
  facilityName: {
    _type: Type.String,
    _default: 'Health Center',
    _description: 'The facility name shown on requisition, stock transfer and goods received printouts',
  },
  logo: {
    src: {
      _type: Type.String,
      _default: null,
      _description: 'A path or URL to an image',
    },
    alt: {
      _type: Type.String,
      _default: 'Logo',
      _description: 'Alt text shown on hover',
    },
    name: {
      _type: Type.String,
      _default: null,
      _description: 'The organization name displayed when image is absent',
    },
  },
  mainStoreLocationTag: {
    _type: Type.String,
    _default: 'Main Store',
    _description:
      'The name of the location tag for the main store. The source or destination of a new stock operation is prefilled when this is the only tag the operation type allows on that side. It needs to match a tag configured for that operation type in the backend',
  },
  nonDrugItemsConceptClassUUID: {
    _type: Type.UUID,
    _description:
      'UUID of the concept class that non-drug stock items are chosen from, when nonDrugItemsConceptSetUUID is empty. Defaults to the CIEL Medical supply class',
    _default: '0dcf23d4-3008-4d8e-b12c-4ec95d1cfd97',
  },
  nonDrugItemsConceptSetUUID: {
    _type: Type.ConceptUuid,
    _description:
      'UUID of the concept set that non-drug stock items are chosen from. If empty, the search finds concepts of the class in nonDrugItemsConceptClassUUID',
    _default: '',
  },
  packingUnitsUUID: {
    _type: Type.ConceptUuid,
    _description: 'UUID for the packaging unit concept (its answers or set members are the selectable units)',
    _default: '162402AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  },
  poorQualityStockReasonUUIDs: {
    _type: Type.Array,
    _elements: {
      _type: Type.UUID,
    },
    _default: ['2450d06c-b2eb-431a-aab9-cfa9c2f32fc9'],
    _description:
      'The UUIDs of the "reason for stock adjustment" concepts that mean stock was disposed of because it was of poor quality. Used to categorise the Disposed stock tile. When any are set, reasons are matched by UUID (locale-independent); when empty, they are matched by name',
  },
  printBalanceOnHand: {
    _type: Type.Boolean,
    _default: false,
    _description: 'Whether to include balance on hand on the printout',
  },
  printItemCost: {
    _type: Type.Boolean,
    _default: false,
    _description: 'Whether to include item costs on the printout',
  },
  stockAdjustmentReasonUUID: {
    _type: Type.ConceptUuid,
    _description: 'UUID for the stock adjustment reasons',
    _default: '3a9021d1-d6c1-4fc2-8e30-ca8e204e44de',
  },
  stockItemCategoryUUID: {
    _type: Type.ConceptUuid,
    _description: 'UUID for the stock item category',
    _default: '8ccf6066-9297-4d76-aaf3-00aa3714d198',
  },
  stockLocationTags: {
    _type: Type.Array,
    _elements: {
      _type: Type.String,
    },
    _default: ['Main Store', 'Main Pharmacy', 'Dispensary'],
    _description:
      "The names of the location tags for stock locations. Locations without one of these tags don't appear in the stock locations table, the user role scope form, stock rules, reports or the location filters. This doesn't change which locations stock operations accept; that is configured per operation type in the backend via the stockmanagement.<type>.sourceLocationTags and .destinationLocationTags global properties (blank by default, allowing any location)",
  },
  stockRoleUUIDs: {
    _type: Type.Array,
    _elements: {
      _type: Type.UUID,
    },
    _default: [
      'd210eb66-2188-11ed-9dff-507b9dea1806',
      'cca4be4b-2188-11ed-9dff-507b9dea1806',
      '84bdd876-4694-11ed-8109-00155dcc3fc0',
      'a49be648-6b0a-11ed-93a2-806d973f13a9',
      '2083fd40-3391-11ed-a667-507b9dea1806',
    ],
    _description: 'The UUIDs of the roles that identify stock roles in the user role scope form',
  },
  stockSourceTypeUUID: {
    _type: Type.ConceptUuid,
    _description: 'UUID for the stock source types',
    _default: '937a0440-95f7-42f6-aaef-16cf611fcf10',
  },
  stockTakeReasonUUID: {
    _type: Type.ConceptUuid,
    _description: 'UUID for the stock take reasons',
    _default: 'faa466c5-0953-4d4f-8ea7-d9a06341c3f3',
  },
  useItemCommonNameAsDisplay: {
    _type: Type.Boolean,
    _description: 'Use item common name as display (true) or drug name as display (false)',
    _default: true,
  },
};

export type ConfigObject = {
  autoPopulateResponsiblePerson: boolean;
  dispensingUnitsUUID: string;
  enablePrintButton: boolean;
  expiredStockReasonUUIDs: Array<string>;
  facilityName: string;
  logo: {
    src: string;
    alt: string;
    name: string;
  };
  mainStoreLocationTag: string;
  nonDrugItemsConceptClassUUID: string;
  nonDrugItemsConceptSetUUID: string;
  packingUnitsUUID: string;
  poorQualityStockReasonUUIDs: Array<string>;
  printBalanceOnHand: boolean;
  printItemCost: boolean;
  stockAdjustmentReasonUUID: string;
  stockItemCategoryUUID: string;
  stockLocationTags: Array<string>;
  stockRoleUUIDs: Array<string>;
  stockSourceTypeUUID: string;
  stockTakeReasonUUID: string;
  useItemCommonNameAsDisplay: boolean;
};
