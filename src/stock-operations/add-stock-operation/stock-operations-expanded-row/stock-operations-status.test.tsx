import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import StockOpertationStatus from './stock-operations-status';

describe('StockOpertationStatus', () => {
  it('shows who filled the status with the given name first', () => {
    render(
      <StockOpertationStatus
        status="Started"
        statusFilledDate="2026-12-14T11:17:00.000Z"
        statusFillerGivenName="Super"
        statusFillerFamilyName="User"
      />,
    );

    expect(screen.getByText('Super User')).toBeInTheDocument();
  });
});
