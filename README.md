# OpenMRS ESM Stock Management App

[![OpenMRS CI](https://github.com/openmrs/openmrs-esm-stock-management-app/actions/workflows/ci.yml/badge.svg)](https://github.com/openmrs/openmrs-esm-stock-management-app/actions/workflows/ci.yml)

The OpenMRS ESM Stock Management app is designed to help healthcare facilities manage inventory of medical supplies, pharmaceuticals, and other stockable items directly within OpenMRS. It facilitates accurate tracking of stock levels, stock movements, and supply chain operations. It uses the [stock management backend module](https://github.com/openmrs/openmrs-module-stockmanagement).

## Key Features

### Core Operations

- **Stock Management**: Comprehensive tracking of drugs, medical supplies, and commodities across multiple locations
- **Stock Operations**: Complete workflow support including:
  - Opening stock balances for initial inventory setup
  - Stock receipts from suppliers with batch tracking
  - Stock issues to locations/patients with dispatch management
  - Transfers between locations
  - Stock adjustments with reason codes
  - Returns processing with acknowledgments
  - Requisition management and fulfillment
  - Stock takes for physical inventory reconciliation
  - Disposal operations for expired/poor quality items

### Dashboard & Monitoring

- **Real-time Metrics**: Live dashboard showing stock levels, alerts, and key performance indicators
- **Smart Alerts**: Automated notifications for expiring stock (6-month forecasting), out-of-stock items, and disposal requirements
- **Inventory Visibility**: Multi-location stock monitoring with historical movement tracking

### Advanced Management

- **Batch Management**: Full batch number tracking with expiry dates and quality control
- **Packaging Units**: Support for multiple units of measure, pack sizes, and dispensing configurations
- **Stock Rules**: Automated reorder levels, minimum/maximum thresholds, and alert frequencies
- **Bulk Operations**: CSV import capabilities for large-scale stock item setup

### Reporting & Analytics

- **Comprehensive Reports**: 14 report types including:
  - Stock forecasting and trend analysis
  - Movement history and transaction reports
  - Expiry forecasting and disposal tracking
  - Fulfillment analysis (full/partial/none)
  - Most/least moving items analytics
- **Print Capabilities**: Generate bin cards, stock cards, and operation vouchers

### Administration

- **User Management**: Role-based permissions with location-specific access control
- **Source Management**: Supplier/vendor setup with preferred vendor assignments
- **Workflow Controls**: Multi-step approval processes for stock operations

### Technical Features

- **Integration**: Deep integration with OpenMRS's drug, location, and encounter models
- **Offline Support**: Operates in both online and offline modes
- **Multi-language**: Support for 40+ languages with internationalization
- **Responsive Design**: Optimized for desktop and tablet interfaces

## Use Cases

- Monitor stock availability at health centers
- Prevent stock-outs by tracking re-order levels
- Manage inbound and outbound inventory for drugs and medical commodities
- Provide real-time stock insights to health workers and supply chain managers

## Requirements

- OpenMRS Platform 2.8.0 or higher
- [Stock Management backend module](https://github.com/openmrs/openmrs-module-stockmanagement) `>= 4.0.0` (plus `webservices.rest >= 2.2.0` and `fhir2 >= 1.2`, as declared in `src/routes.json`)
- Admin privileges to install and configure the app

## Installation

1. Install the [stock management backend module](https://github.com/openmrs/openmrs-module-stockmanagement) on your OpenMRS server
2. Add the frontend module to your distribution by following the [O3 configuration, setup and deployment guide](https://openmrs.atlassian.net/wiki/x/YgabAQ)
3. Configure initial settings:
   - Set up locations for stock management
   - Define stock items and sources
   - Configure user roles and permissions

## Configuration

The following configuration options are available for customization:

### Essential Configuration Options

These must be configured to match your OpenMRS concept dictionary. These UUIDs link the stock management system to the appropriate concepts in your OpenMRS installation:

- **`packingUnitsUUID`** - UUID of the concept set containing packaging unit options (e.g., "Box", "Bottle", "Strip"). Used when defining how stock items are packaged for storage and distribution.

- **`dispensingUnitsUUID`** - UUID of the concept set for dispensing units (e.g., "Tablet", "ml", "Capsule"). Used when dispensing stock items to patients or other locations.

- **`stockAdjustmentReasonUUID`** - UUID of the concept set containing reasons for stock adjustments (e.g., "Expired", "Damaged", "Lost", "Found"). Required for tracking why stock levels were manually adjusted.

- **`stockTakeReasonUUID`** - UUID of the concept set for stock take reasons (e.g., "Routine Count", "Audit", "Investigation"). Used during physical inventory reconciliation processes.

- **`stockSourceTypeUUID`** - UUID of the concept set defining types of stock sources (e.g., "Supplier", "Pharmacy", "Ward"). Used to categorize where stock comes from or goes to.

- **`stockItemCategoryUUID`** - UUID of the concept set for categorizing stock items (e.g., "Drug", "Medical Supply", "Laboratory Supply"). Used for organizing and filtering stock items.

- **`nonDrugItemsConceptSetUUID`** _(optional)_ - UUID of the concept set that non-drug stock items are chosen from (e.g., gloves, syringes, lab consumables). If empty, the item search finds concepts of the class in `nonDrugItemsConceptClassUUID`.

- **`nonDrugItemsConceptClassUUID`** - UUID of the concept class that non-drug stock items are chosen from when `nonDrugItemsConceptSetUUID` is empty. Defaults to the CIEL Medical supply class (`0dcf23d4-3008-4d8e-b12c-4ec95d1cfd97`).

```json
{
  "packingUnitsUUID": "a6d438fe-05c1-4d4d-9755-c11cf6b0b3b9",
  "dispensingUnitsUUID": "162402AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  "stockAdjustmentReasonUUID": "3a9021d1-d6c1-4fc2-8e30-ca8e204e44de",
  "stockTakeReasonUUID": "faa466c5-0953-4d4f-8ea7-d9a06341c3f3",
  "stockSourceTypeUUID": "937a0440-95f7-42f6-aaef-16cf611fcf10",
  "stockItemCategoryUUID": "8ccf6066-9297-4d76-aaf3-00aa3714d198"
}
```

### Display & Behavior Options

- **`useItemCommonNameAsDisplay`** _(default: true)_ - When true, displays the common name of stock items in the UI. When false, displays the drug name instead. Useful for sites that prefer clinical vs. common terminology.

- **`autoPopulateResponsiblePerson`** _(default: false)_ - When enabled, automatically fills in the currently logged-in user as the responsible person for stock operations. Saves time for single-user workflows but may not be appropriate for multi-user scenarios.

- **`enablePrintButton`** _(default: true)_ - Controls whether print buttons appear in the stock management interface. Set to false if printing capabilities are not needed or if using custom printing solutions.

- **`printItemCost`** _(default: false)_ - When enabled, includes item costs on printed reports and documents. Enable only if cost information should be visible on printed materials.

- **`printBalanceOnHand`** _(default: false)_ - When enabled, includes current stock balance information on printed reports. Useful for inventory tracking but may not be needed for all report types.

```json
{
  "useItemCommonNameAsDisplay": true,
  "autoPopulateResponsiblePerson": false,
  "enablePrintButton": true,
  "printItemCost": false,
  "printBalanceOnHand": false
}
```

### Organization Branding

Customize the appearance of printed reports and system branding:

- **`logo.src`** - Path or URL to your organization's logo image. Will be displayed on printed reports and system headers.

- **`logo.alt`** _(default: "Logo")_ - Alternative text for the logo image, shown on hover and for accessibility.

- **`logo.name`** - Organization name displayed when the logo image is unavailable or not set.

```json
{
  "logo": {
    "src": "/images/my-organization-logo.png",
    "alt": "My Healthcare Organization Logo",
    "name": "My Healthcare Organization"
  }
}
```

### Facility, Stock Roles & Location Tags

The defaults match the Reference Application. Set these to match your distribution:

- **`facilityName`** _(default: "Health Center")_ - The facility name shown on requisition, stock transfer and goods received printouts.

- **`stockRoleUUIDs`** - UUIDs of the roles that identify stock roles in the user role scope form. The defaults are the Inventory Clerk, Inventory Manager, Inventory Dispensing, Inventory Reporting and Inventory Administrator roles from the Reference Application demo content.

- **`stockLocationTags`** _(default: ["Main Store", "Main Pharmacy", "Dispensary"])_ - Names of the location tags for stock locations. Locations without one of these tags don't appear in the stock locations table, the user role scope form, stock rules, reports or the location filters. This doesn't change which locations stock operations accept; that is configured per operation type in the backend via the `stockmanagement.<type>.sourceLocationTags` and `.destinationLocationTags` global properties (blank by default, allowing any location).

- **`mainStoreLocationTag`** _(default: "Main Store")_ - Name of the location tag for the main store. The source or destination of a new stock operation is prefilled when this is the only tag the operation type allows on that side. It needs to match a tag configured for that operation type in the backend.

```json
{
  "facilityName": "My Health Facility",
  "stockRoleUUIDs": ["d210eb66-2188-11ed-9dff-507b9dea1806"],
  "stockLocationTags": ["Main Store", "Main Pharmacy", "Dispensary", "Ward Store"]
}
```

Refer to the [OpenMRS frontend configuration guide](https://openmrs.atlassian.net/wiki/x/nAP-C) for how to apply these settings.

## Documentation

For full documentation, visit the [OpenMRS Wiki - Stock Module](https://openmrs.atlassian.net/wiki/x/zg2bAQ).

## License

This app is released under the [MPL 2.0 license with Healthcare Disclaimer](LICENSE).
