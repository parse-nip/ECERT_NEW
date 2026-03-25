import React from 'react';
import { OwlProps } from '../types';

export const OwlIcon: React.FC<OwlProps> = ({ className }) => {
  return (
    <div className={`bg-gray-400 ${className || ''}`} />
  );
};