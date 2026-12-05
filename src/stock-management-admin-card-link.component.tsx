import React from 'react';
import { useTranslation } from 'react-i18next';
import { Layer, ClickableTile } from '@carbon/react';
import { ArrowRight } from '@carbon/react/icons';

const StockManagementCardLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Layer>
      <ClickableTile href={window.getOpenmrsSpaBase() + 'stock-management/configuration'} rel="noopener noreferrer">
        <div>
          <div className="heading">{t('manageStock', 'Manage Stock')}</div>
          <div className="content">{t('stockConfiguration', 'Stock configuration')}</div>
        </div>
        <div className="iconWrapper">
          <ArrowRight size={16} />
        </div>
      </ClickableTile>
    </Layer>
  );
};

export default StockManagementCardLink;
