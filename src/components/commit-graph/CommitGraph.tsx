'use client';

import { Stage, Layer, Circle, Line, Text, Group } from 'react-konva';
import { RepositoryState, Commit, CommitNode } from '@/types/git';
import { useState, useMemo, useEffect } from 'react';

interface CommitGraphProps {
  repositoryState: RepositoryState;
  onCommitClick: (commit: Commit) => void;
}

export default function CommitGraph({ repositoryState, onCommitClick }: CommitGraphProps) {
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [konvaError, setKonvaError] = useState(false);

  const commitNodes = useMemo(() => {
    const nodes: CommitNode[] = [];
    const { commits } = repositoryState;
    
    if (commits.length === 0) return nodes;

    // Sort commits by timestamp
    const sortedCommits = [...commits].sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    // Calculate positions
    const levelHeight = 120;
    const nodeSpacing = 150;
    const startX = 100;
    const startY = 100;

    sortedCommits.forEach((commit, index) => {
      const level = index;
      const x = startX + (level * nodeSpacing);
      const y = startY + (level * levelHeight);

      nodes.push({
        id: commit.id,
        x,
        y,
        commit,
        level,
      });
    });

    return nodes;
  }, [repositoryState]);

  const connections = useMemo(() => {
    const lines: Array<{ points: number[]; color: string }> = [];
    
    commitNodes.forEach((node) => {
      node.commit.parentIds.forEach((parentId) => {
        const parentNode = commitNodes.find(n => n.commit.id === parentId);
        if (parentNode) {
          lines.push({
            points: [
              parentNode.x, parentNode.y,
              node.x, node.y
            ],
            color: '#6b7280'
          });
        }
      });
    });

    return lines;
  }, [commitNodes]);

  const handleStageResize = () => {
    const container = document.getElementById('commit-graph-container');
    if (container) {
      setStageSize({
        width: container.offsetWidth,
        height: container.offsetHeight,
      });
    }
  };

  // Resize on mount and window resize
  useEffect(() => {
    handleStageResize();
    window.addEventListener('resize', handleStageResize);
    return () => window.removeEventListener('resize', handleStageResize);
  }, []);

  // Handle Konva errors
  useEffect(() => {
    const handleError = (e: ErrorEvent) => {
      if (e.message.includes('Brave shield') || e.message.includes('Konva')) {
        setKonvaError(true);
      }
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (konvaError) {
    return (
      <div className="w-full h-full bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center">
        <div className="text-center p-6">
          <div className="text-red-600 mb-2">⚠️ Konva Error</div>
          <div className="text-sm text-gray-600 mb-4">
            Please disable Brave Shield or use a different browser
          </div>
          <div className="text-xs text-gray-500">
            Commit Graph visualization is not available
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      id="commit-graph-container"
      className="w-full h-full bg-gray-50 border border-gray-200 rounded-lg"
      style={{ minHeight: '400px' }}
    >
      <Stage width={stageSize.width} height={stageSize.height}>
        <Layer>
          {/* Draw connections first (behind nodes) */}
          {connections.map((connection) => (
            <Line
              key={`${connection.points[0]}-${connection.points[1]}-${connection.points[2]}-${connection.points[3]}`}
              points={connection.points}
              stroke={connection.color}
              strokeWidth={2}
              lineCap="round"
            />
          ))}

          {/* Draw commit nodes */}
          {commitNodes.map((node) => (
            <Group key={node.id}>
              {/* Commit circle */}
              <Circle
                x={node.x}
                y={node.y}
                radius={20}
                fill={node.commit.id === repositoryState.head ? '#10b981' : '#3b82f6'}
                stroke={node.commit.id === repositoryState.head ? '#059669' : '#2563eb'}
                strokeWidth={2}
                onClick={() => onCommitClick(node.commit)}
                onTap={() => onCommitClick(node.commit)}
                shadowColor="black"
                shadowBlur={4}
                shadowOffset={{ x: 2, y: 2 }}
                shadowOpacity={0.3}
              />
              
              {/* Commit ID text */}
              <Text
                x={node.x - 15}
                y={node.y + 30}
                text={node.commit.id.substring(0, 7)}
                fontSize={10}
                fill="#374151"
                width={30}
                align="center"
              />
              
              {/* Commit message */}
              <Text
                x={node.x - 40}
                y={node.y - 40}
                text={node.commit.message}
                fontSize={12}
                fill="#1f2937"
                width={80}
                align="center"
              />
            </Group>
          ))}

          {/* Branch labels */}
          {repositoryState.branches.map((branch) => {
            const branchCommit = commitNodes.find(node => node.commit.id === branch.commitId);
            if (branchCommit) {
              return (
                <Text
                  key={branch.name}
                  x={branchCommit.x + 30}
                  y={branchCommit.y - 10}
                  text={branch.name}
                  fontSize={11}
                  fill={branch.name === repositoryState.currentBranch ? '#dc2626' : '#6b7280'}
                  fontStyle="bold"
                />
              );
            }
            return null;
          })}
        </Layer>
      </Stage>
    </div>
  );
}
