'use client';

import { RepositoryState, Commit } from '@/types/git';
import { useState, useEffect, useRef, useCallback } from 'react';

interface InteractiveCommitGraphProps {
  repositoryState: RepositoryState;
  onCommitClick: (commit: Commit) => void;
}

interface CommitNode {
  commit: Commit;
  x: number;
  y: number;
  level: number;
  branch: string;
}

export default function InteractiveCommitGraph({ repositoryState, onCommitClick }: InteractiveCommitGraphProps) {
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { commits, branches, currentBranch, head } = repositoryState;

  useEffect(() => {
    const updateSize = () => {
      const container = document.getElementById('interactive-commit-graph-container');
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

  const handleWheel = useCallback((e: WheelEvent) => {
    // Only prevent default if we're actually zooming
    e.preventDefault();
    e.stopPropagation();
    
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(3, zoom * delta));
    setZoom(newZoom);
  }, [zoom]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) { // Left mouse button
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      e.preventDefault();
      e.stopPropagation();
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  // Add wheel event listener with passive: false
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('wheel', handleWheel, { passive: false });
    
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [handleWheel]);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Calculate symmetric tree layout
  const calculateTreeLayout = () => {
    if (commits.length === 0) return [];

    // Sort commits by timestamp
    const sortedCommits = [...commits].sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const nodes: CommitNode[] = [];
    const levelHeight = 120;
    const branchSpacing = 300; // Increased spacing for better symmetry
    const startX = 400; // Center position
    const startY = 100;

    // Group commits by branch
    const branchCommits: { [branchName: string]: Commit[] } = {};
    sortedCommits.forEach(commit => {
      if (!branchCommits[commit.branch]) {
        branchCommits[commit.branch] = [];
      }
      branchCommits[commit.branch].push(commit);
    });

    // Sort branches by creation order (main first, then others)
    const branchNames = Object.keys(branchCommits);
    const mainBranch = branchNames.find(name => name === 'main') || branchNames[0];
    const otherBranches = branchNames.filter(name => name !== mainBranch);
    const orderedBranches = [mainBranch, ...otherBranches];

    // Calculate positions for each branch
    const branchPositions: { [branchName: string]: number } = {};
    
    // Main branch goes in the center
    branchPositions[mainBranch] = startX;
    
    // Other branches are distributed symmetrically around main
    otherBranches.forEach((branchName, index) => {
      const totalBranches = otherBranches.length;
      if (totalBranches === 1) {
        // Single branch: place to the right
        branchPositions[branchName] = startX + branchSpacing;
      } else if (totalBranches === 2) {
        // Two branches: place left and right
        branchPositions[branchName] = startX + (index === 0 ? -branchSpacing : branchSpacing);
      } else {
        // Multiple branches: distribute symmetrically
        const isEven = totalBranches % 2 === 0;
        const half = Math.floor(totalBranches / 2);
        const offset = isEven 
          ? (index - half + 0.5) * branchSpacing
          : (index - half) * branchSpacing;
        branchPositions[branchName] = startX + offset;
      }
    });

    // Process commits in chronological order
    sortedCommits.forEach((commit, index) => {
      let x = branchPositions[commit.branch];
      let y = startY + (index * levelHeight);
      let level = index;
      let branch = commit.branch;

      // If this commit has parents, position it relative to its parent
      if (commit.parentIds.length > 0) {
        const parentCommit = sortedCommits.find(c => c.id === commit.parentIds[0]);
        if (parentCommit) {
          const parentNode = nodes.find(n => n.commit.id === parentCommit.id);
          if (parentNode) {
            // If switching branches, use the branch position
            if (parentNode.branch !== commit.branch) {
              x = branchPositions[commit.branch];
              level = parentNode.level + 1;
              y = startY + (level * levelHeight);
            } else {
              // Continue on same branch
              x = parentNode.x;
              level = parentNode.level + 1;
              y = startY + (level * levelHeight);
            }
          }
        }
      }

      nodes.push({
        commit,
        x,
        y,
        level,
        branch: commit.branch
      });
    });

    return nodes;
  };

  const commitNodes = calculateTreeLayout();

  if (commits.length === 0) {
    return (
      <div 
        id="interactive-commit-graph-container"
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

  // Calculate total graph dimensions
  const minX = Math.min(...commitNodes.map(n => n.x)) - 200;
  const maxX = Math.max(...commitNodes.map(n => n.x)) + 200;
  const maxY = Math.max(...commitNodes.map(n => n.y)) + 200;
  const graphWidth = Math.max(800, maxX - minX);
  const graphHeight = Math.max(600, maxY);

  return (
    <div 
      ref={containerRef}
      id="interactive-commit-graph-container"
      className="w-full h-full bg-gray-50 border border-gray-200 rounded-lg relative overflow-hidden"
      style={{ minHeight: '400px' }}
    >
      {/* Controls */}
      <div className="absolute top-2 right-2 z-10 flex gap-2">
        <button
          onClick={() => setZoom(prev => Math.min(3, prev * 1.2))}
          className="px-2 py-1 bg-white border border-gray-300 rounded text-xs hover:bg-gray-50"
        >
          +
        </button>
        <button
          onClick={() => setZoom(prev => Math.max(0.1, prev * 0.8))}
          className="px-2 py-1 bg-white border border-gray-300 rounded text-xs hover:bg-gray-50"
        >
          -
        </button>
        <button
          onClick={resetView}
          className="px-2 py-1 bg-white border border-gray-300 rounded text-xs hover:bg-gray-50"
        >
          Reset
        </button>
        <div className="px-2 py-1 bg-white border border-gray-300 rounded text-xs">
          {Math.round(zoom * 100)}%
        </div>
      </div>

      {/* Instructions */}
      <div className="absolute top-2 left-2 z-10 bg-white border border-gray-300 rounded px-2 py-1 text-xs text-gray-600">
        Scroll to zoom • Drag to pan
      </div>

      <svg
        ref={svgRef}
        width={containerSize.width}
        height={containerSize.height}
        className="absolute inset-0 cursor-grab"
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          {/* Gradient for commit circles */}
          <radialGradient id="commitGradient" cx="50%" cy="30%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3"/>
            <stop offset="100%" stopColor="#000000" stopOpacity="0.1"/>
          </radialGradient>
          
          {/* Arrow marker */}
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

          {/* Shadow filter */}
          <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="2" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.3"/>
          </filter>
        </defs>

        {/* Background grid */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#e5e7eb" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect x={minX} y={0} width={graphWidth} height={graphHeight} fill="url(#grid)" />
        </g>

        {/* Main graph content */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Draw connections */}
          {commitNodes.map((node) => {
            const parentNodes = node.commit.parentIds.map(parentId => 
              commitNodes.find(n => n.commit.id === parentId)
            ).filter(Boolean) as CommitNode[];

            return parentNodes.map((parentNode, index) => (
              <line
                key={`${parentNode.commit.id}-${node.commit.id}-${index}`}
                x1={parentNode.x}
                y1={parentNode.y}
                x2={node.x}
                y2={node.y}
                stroke="#6b7280"
                strokeWidth="3"
                markerEnd="url(#arrowhead)"
                className="transition-all duration-200"
              />
            ));
          })}

          {/* Draw branch lines */}
          {Object.entries(
            commitNodes.reduce((acc, node) => {
              if (!acc[node.branch]) acc[node.branch] = [];
              acc[node.branch].push(node);
              return acc;
            }, {} as { [key: string]: CommitNode[] })
          ).map(([branchName, branchNodes]) => {
            if (branchNodes.length < 2) return null;
            
            const sortedBranchNodes = branchNodes.sort((a, b) => a.level - b.level);
            const pathData = sortedBranchNodes
              .map((node, index) => `${index === 0 ? 'M' : 'L'} ${node.x} ${node.y}`)
              .join(' ');

            return (
              <path
                key={`branch-${branchName}`}
                d={pathData}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="2"
                strokeDasharray="5,5"
                opacity="0.5"
              />
            );
          })}

          {/* Draw commit nodes */}
          {commitNodes.map((node) => {
            const isHead = node.commit.id === head;
            const isCurrentBranch = node.branch === currentBranch;
            
            return (
              <g key={node.commit.id}>
                {/* Commit circle with shadow */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="30"
                  fill={isHead ? '#10b981' : isCurrentBranch ? '#3b82f6' : '#6b7280'}
                  stroke={isHead ? '#059669' : isCurrentBranch ? '#2563eb' : '#4b5563'}
                  strokeWidth="4"
                  className="cursor-pointer hover:opacity-80 transition-all duration-200"
                  onClick={() => onCommitClick(node.commit)}
                  filter="url(#shadow)"
                />
                
                {/* Inner circle for depth */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="20"
                  fill="url(#commitGradient)"
                  className="pointer-events-none"
                />
                
                {/* Commit ID */}
                <text
                  x={node.x}
                  y={node.y + 5}
                  textAnchor="middle"
                  className="text-xs fill-white font-mono font-bold pointer-events-none"
                >
                  {node.commit.id.substring(0, 7)}
                </text>
                
                {/* Commit message */}
                <text
                  x={node.x}
                  y={node.y - 50}
                  textAnchor="middle"
                  className="text-sm fill-gray-700 font-medium pointer-events-none"
                  width="200"
                >
                  {node.commit.message.length > 25 ? node.commit.message.substring(0, 25) + '...' : node.commit.message}
                </text>
                
                {/* Branch label */}
                <rect
                  x={node.x - 30}
                  y={node.y + 40}
                  width="60"
                  height="20"
                  rx="10"
                  fill={isCurrentBranch ? '#dc2626' : '#6b7280'}
                  className="pointer-events-none"
                />
                <text
                  x={node.x}
                  y={node.y + 53}
                  textAnchor="middle"
                  className="text-xs fill-white font-bold pointer-events-none"
                >
                  {node.branch}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
