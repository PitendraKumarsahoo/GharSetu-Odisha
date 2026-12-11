import React from 'react';
import { PropertyListing } from '../types/marketplace';
import { OdishaAffordabilityEmiCalculator } from './OdishaAffordabilityEmiCalculator';

interface RentalCalculatorWidgetProps {
  property: PropertyListing;
}

export const RentalCalculatorWidget: React.FC<RentalCalculatorWidgetProps> = ({ property }) => {
  return <OdishaAffordabilityEmiCalculator property={property} />;
};
