'use client';

import dynamic from 'next/dynamic';
import { RepositoryState } from '@/types/git';

interface TerminalProps {
  onRepositoryChange: (state: RepositoryState) => void;
}

// Use SimpleTerminal instead of xterm.js for now
const Terminal = dynamic(() => import('./SimpleTerminal'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-gray-900 text-green-400">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-400 mx-auto mb-2"></div>
        <p>Loading Terminal...</p>
      </div>
    </div>
  ),
});

export default function TerminalWrapper({ onRepositoryChange }: TerminalProps) {
  return <Terminal onRepositoryChange={onRepositoryChange} />;
}
