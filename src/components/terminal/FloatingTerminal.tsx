'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Terminal as XTerminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { GitApiService } from '@/services/git-api';
import { RepositoryState } from '@/types/git';
import { 
  Maximize2, 
  Minimize2, 
  X, 
  Terminal as TerminalIcon,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface FloatingTerminalProps {
  onRepositoryChange: (state: RepositoryState) => void;
  isVisible: boolean;
  onToggle: () => void;
}

const FloatingTerminal: React.FC<FloatingTerminalProps> = ({ 
  onRepositoryChange, 
  isVisible, 
  onToggle 
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const currentLineRef = useRef<string>('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [size, setSize] = useState({ width: 600, height: 400 });

  const writeToTerminal = useCallback((text: string) => {
    if (xtermRef.current) {
      xtermRef.current.write(text.replace(/\n/g, '\r\n'));
    }
  }, []);

  const executeCommand = useCallback(async (command: string) => {
    try {
      const result = await GitApiService.executeCommand(command);
      writeToTerminal(`\r\n${result.output}\r\n`);
      onRepositoryChange(result.repositoryState);
    } catch (error) {
      writeToTerminal(`\r\nError: ${error}\r\n`);
    }
  }, [writeToTerminal, onRepositoryChange]);

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return;

    const terminal = new XTerminal({
      theme: {
        background: '#1f2937',
        foreground: '#f9fafb',
        cursor: '#f9fafb',
        selection: '#374151',
        black: '#000000',
        red: '#ef4444',
        green: '#10b981',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        magenta: '#8b5cf6',
        cyan: '#06b6d4',
        white: '#f9fafb',
        brightBlack: '#6b7280',
        brightRed: '#f87171',
        brightGreen: '#34d399',
        brightYellow: '#fbbf24',
        brightBlue: '#60a5fa',
        brightMagenta: '#a78bfa',
        brightCyan: '#22d3ee',
        brightWhite: '#ffffff',
      },
      fontSize: 14,
      fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
      cursorBlink: true,
      cursorStyle: 'block',
    });

    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // Initial welcome message
    writeToTerminal('Welcome to Git Visualized Engine!\r\n');
    writeToTerminal('Type git commands to see the visualization.\r\n');
    writeToTerminal('$ ');

    // Handle terminal input
    terminal.onData((data) => {
      const code = data.charCodeAt(0);
      
      if (code === 13) { // Enter key
        const command = currentLineRef.current.trim();
        currentLineRef.current = '';
        
        if (command) {
          writeToTerminal(`\r\n`);
          executeCommand(command);
          writeToTerminal('$ ');
        } else {
          writeToTerminal('$ ');
        }
      } else if (code === 127) { // Backspace
        if (currentLineRef.current.length > 0) {
          currentLineRef.current = currentLineRef.current.slice(0, -1);
          terminal.write('\b \b');
        }
      } else if (code >= 32) { // Printable characters
        currentLineRef.current += data;
        terminal.write(data);
      }
    });

    return () => {
      terminal.dispose();
    };
  }, [writeToTerminal, executeCommand]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (fitAddonRef.current && xtermRef.current) {
        fitAddonRef.current.fit();
      }
    };

    if (isVisible && !isMinimized) {
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [isVisible, isMinimized]);

  // Improved drag handling with smooth movement
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget || (e.target as HTMLElement).closest('.terminal-header')) {
      e.preventDefault();
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      e.preventDefault();
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      
      // Constrain to viewport
      const maxX = window.innerWidth - (isMaximized ? window.innerWidth - 40 : size.width);
      const maxY = window.innerHeight - (isMaximized ? window.innerHeight - 100 : size.height);
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY))
      });
    }
  }, [isDragging, dragStart, isMaximized, size]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove, { passive: false });
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none'; // Prevent text selection while dragging
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const toggleMaximize = () => {
    setIsMaximized(!isMaximized);
    if (!isMaximized) {
      setSize({ width: window.innerWidth - 40, height: window.innerHeight - 100 });
      setPosition({ x: 20, y: 20 });
    } else {
      setSize({ width: 600, height: 400 });
    }
  };

  if (!isVisible) return null;

  const currentSize = isMaximized 
    ? { width: window.innerWidth - 40, height: window.innerHeight - 100 }
    : size;

  return (
    <div
      className={`fixed bg-gray-800 rounded-lg shadow-2xl border border-gray-600 z-50 transition-all duration-200 ${
        isMinimized ? 'h-12' : ''
      } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{
        left: position.x,
        top: position.y,
        width: currentSize.width,
        height: isMinimized ? 48 : currentSize.height,
        minWidth: 400,
        minHeight: isMinimized ? 48 : 200,
        transform: isDragging ? 'scale(1.02)' : 'scale(1)',
        boxShadow: isDragging ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)' : '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Header */}
      <div className="terminal-header flex items-center justify-between bg-gray-700 px-4 py-2 rounded-t-lg cursor-grab select-none">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-4 h-4 text-green-400" />
          <span className="text-sm font-medium text-white">Terminal</span>
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={toggleMinimize}
            className="p-1 hover:bg-gray-600 rounded transition-colors"
            title={isMinimized ? 'Restore' : 'Minimize'}
          >
            {isMinimized ? <ChevronUp className="w-4 h-4 text-gray-300" /> : <ChevronDown className="w-4 h-4 text-gray-300" />}
          </button>
          
          <button
            onClick={toggleMaximize}
            className="p-1 hover:bg-gray-600 rounded transition-colors"
            title={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? <Minimize2 className="w-4 h-4 text-gray-300" /> : <Maximize2 className="w-4 h-4 text-gray-300" />}
          </button>
          
          <button
            onClick={onToggle}
            className="p-1 hover:bg-red-600 rounded transition-colors"
            title="Close"
          >
            <X className="w-4 h-4 text-gray-300" />
          </button>
        </div>
      </div>

      {/* Terminal Content */}
      {!isMinimized && (
        <div className="flex-grow custom-scrollbar" style={{ height: 'calc(100% - 48px)' }}>
          <div ref={terminalRef} className="w-full h-full" />
        </div>
      )}
    </div>
  );
};

export default FloatingTerminal;
