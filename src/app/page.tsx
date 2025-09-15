'use client';

import { useState, useEffect } from 'react';
import TerminalWrapper from '@/components/terminal/TerminalWrapper';
import InteractiveCommitGraph from '@/components/commit-graph/InteractiveCommitGraph';
import CommitModal from '@/components/modal/CommitModal';
import { RepositoryState, Commit } from '@/types/git';
import { GitApiService } from '@/services/git-api';
import { GitBranch, Terminal as TerminalIcon, GitCommit } from 'lucide-react';

export default function Home() {
  const [repositoryState, setRepositoryState] = useState<RepositoryState>({
    commits: [],
    branches: [{ name: 'main', commitId: '' }],
    currentBranch: 'main',
    head: '',
  });
  const [selectedCommit, setSelectedCommit] = useState<Commit | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    // Load initial repository state
    loadRepositoryState();
  }, []);

  const loadRepositoryState = async () => {
    try {
      const state = await GitApiService.getRepositoryState();
      setRepositoryState(state);
    } catch (error) {
      console.error('Failed to load repository state:', error);
    }
  };

  const handleRepositoryChange = (newState: RepositoryState) => {
    console.log('Repository state changed:', newState);
    setRepositoryState(newState);
  };

  const handleCommitClick = (commit: Commit) => {
    setSelectedCommit(commit);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedCommit(null);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <GitCommit className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                Git Visualized Engine
              </h1>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <GitBranch className="h-4 w-4" />
                <span>Branch: {repositoryState.currentBranch}</span>
              </div>
              <div className="flex items-center space-x-1">
                <TerminalIcon className="h-4 w-4" />
                <span>Commits: {repositoryState.commits.length}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Vertical Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Commit Graph Section - Takes most space */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="px-4 py-3 border-b bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <GitCommit className="h-5 w-5 mr-2" />
                Commit Graph
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Scroll to zoom • Drag to pan • Click commits for details
              </p>
            </div>
            <div className="p-4">
              <InteractiveCommitGraph 
                repositoryState={repositoryState} 
                onCommitClick={handleCommitClick}
              />
            </div>
          </div>

          {/* Terminal Section - Compact at bottom */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="px-4 py-3 border-b bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <TerminalIcon className="h-5 w-5 mr-2" />
                Terminal
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Type git commands to see the visualization
              </p>
            </div>
            <div className="p-4">
              <TerminalWrapper onRepositoryChange={handleRepositoryChange} />
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            How to use:
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800">
            <div>
              <h4 className="font-medium mb-2">Basic Commands:</h4>
              <ul className="space-y-1">
                <li>• <code className="bg-blue-100 px-1 rounded">git init</code> - Initialize repository</li>
                <li>• <code className="bg-blue-100 px-1 rounded">git status</code> - Check repository status</li>
                <li>• <code className="bg-blue-100 px-1 rounded">git log</code> - View commit history</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Commit & Branch Commands:</h4>
              <ul className="space-y-1">
                <li>• <code className="bg-blue-100 px-1 rounded">git commit -m &quot;message&quot;</code> - Create commit</li>
                <li>• <code className="bg-blue-100 px-1 rounded">git branch &lt;name&gt;</code> - Create branch</li>
                <li>• <code className="bg-blue-100 px-1 rounded">git checkout &lt;name&gt;</code> - Switch branch</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Commit Modal */}
      <CommitModal
        commit={selectedCommit}
        isOpen={isModalOpen}
        onClose={closeModal}
      />
    </div>
  );
}
