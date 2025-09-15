'use client';

import dynamic from 'next/dynamic';
import { RepositoryState } from '@/types/git';
import React from 'react';

interface FloatingTerminalWrapperProps {
  onRepositoryChange: (state: RepositoryState) => void;
  isVisible: boolean;
  onToggle: () => void;
}

const DynamicFloatingTerminal = dynamic(() => import('./FloatingTerminal'), {
  ssr: false,
  loading: () => (
    <div className="fixed bg-gray-800 rounded-lg shadow-2xl border border-gray-600 z-50 p-4">
      <div className="text-white">Loading Terminal...</div>
    </div>
  ),
});

const FloatingTerminalWrapper: React.FC<FloatingTerminalWrapperProps> = ({ 
  onRepositoryChange, 
  isVisible, 
  onToggle 
}) => {
  return (
    <DynamicFloatingTerminal 
      onRepositoryChange={onRepositoryChange} 
      isVisible={isVisible}
      onToggle={onToggle}
    />
  );
};

export default FloatingTerminalWrapper;
