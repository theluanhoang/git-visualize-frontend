'use client';

import { RepositoryState, Commit } from '@/types/git';
import { useState, useEffect } from 'react';

interface SimpleCommitGraphProps {
  repositoryState: RepositoryState;
  onCommitClick: (commit: Commit) => void;
}

export default function SimpleCommitGraph({ repositoryState, onCommitClick }: SimpleCommitGraphProps) {
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });

  useEffect(() => {
    const updateSize = () => {
      const container = document.getElementById('simple-commit-graph-container');
      if (container) {
        setContainerSize({
          width: container.offsetWidth,
          height: container.offsetHeight,
        });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const { commits, branches, currentBranch, head } = repositoryState;

  if (commits.length === 0) {
    return (
      <div 
        id="simple-commit-graph-container"
        className="w-full h-full bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center"
        style={{ minHeight: '400px' }}
      >
        <div className="text-center text-gray-500">
          <div className="text-lg mb-2">📊</div>
          <div>No commits yet</div>
          <div className="text-sm mt-1">Create a commit to see the graph</div>
        </div>
      </div>
    );
  }

  // Sort commits by timestamp
  const sortedCommits = [...commits].sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const nodeSpacing = 200;
  const levelHeight = 150;
  const startX = 100;
  const startY = 100;

  return (
    <div 
      id="simple-commit-graph-container"
      className="w-full h-full bg-gray-50 border border-gray-200 rounded-lg relative overflow-auto"
      style={{ minHeight: '400px' }}
    >
      <svg width={containerSize.width} height={containerSize.height} className="absolute inset-0">
        {/* Draw connections */}
        {sortedCommits.map((commit, index) => {
          const x = startX + (index * nodeSpacing);
          const y = startY + (index * levelHeight);
          
          return commit.parentIds.map((parentId, parentIndex) => {
            const parentCommit = sortedCommits.find(c => c.id === parentId);
            if (!parentCommit) return null;
            
            const parentIndex2 = sortedCommits.findIndex(c => c.id === parentId);
            const parentX = startX + (parentIndex2 * nodeSpacing);
            const parentY = startY + (parentIndex2 * levelHeight);
            
            return (
              <line
                key={`${parentId}-${commit.id}-${parentIndex}`}
                x1={parentX}
                y1={parentY}
                x2={x}
                y2={y}
                stroke="#6b7280"
                strokeWidth="2"
                markerEnd="url(#arrowhead)"
              />
            );
          });
        })}

        {/* Draw commit nodes */}
        {sortedCommits.map((commit, index) => {
          const x = startX + (index * nodeSpacing);
          const y = startY + (index * levelHeight);
          const isHead = commit.id === head;
          
          return (
            <g key={commit.id}>
              {/* Commit circle */}
              <circle
                cx={x}
                cy={y}
                r="25"
                fill={isHead ? '#10b981' : '#3b82f6'}
                stroke={isHead ? '#059669' : '#2563eb'}
                strokeWidth="3"
                className="cursor-pointer hover:opacity-80"
                onClick={() => onCommitClick(commit)}
              />
              
              {/* Commit ID */}
              <text
                x={x}
                y={y + 5}
                textAnchor="middle"
                className="text-xs fill-white font-mono pointer-events-none"
              >
                {commit.id.substring(0, 7)}
              </text>
              
              {/* Commit message */}
              <text
                x={x}
                y={y - 40}
                textAnchor="middle"
                className="text-sm fill-gray-700 font-medium pointer-events-none"
                width="150"
              >
                {commit.message.length > 20 ? commit.message.substring(0, 20) + '...' : commit.message}
              </text>
              
              {/* Branch label */}
              {branches.find(b => b.commitId === commit.id) && (
                <text
                  x={x + 40}
                  y={y - 10}
                  className="text-xs fill-red-600 font-bold pointer-events-none"
                >
                  {branches.find(b => b.commitId === commit.id)?.name}
                </text>
              )}
            </g>
          );
        })}

        {/* Arrow marker definition */}
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="7"
            refX="9"
            refY="3.5"
            orient="auto"
          >
            <polygon
              points="0 0, 10 3.5, 0 7"
              fill="#6b7280"
            />
          </marker>
        </defs>
      </svg>
    </div>
  );
}
