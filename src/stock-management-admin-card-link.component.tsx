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
          <div className="heading">{t('stockConfiguration', 'Stock configuration')}</div>
          <div className="content">
            {t('configureStockSourcesAndScopes', 'Manage stock sources and user role scopes.')}
          </div>
        </div>
        <div className="iconWrapper">
          <ArrowRight size={16} />
        </div>
      </ClickableTile>
    </Layer>
  );
};

export default StockManagementCardLink;
