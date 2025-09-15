'use client';

import { useState, useRef, useCallback } from 'react';
import { GitApiService } from '@/services/git-api';
import { RepositoryState } from '@/types/git';

interface SimpleTerminalProps {
  onRepositoryChange: (state: RepositoryState) => void;
}

export default function SimpleTerminal({ onRepositoryChange }: SimpleTerminalProps) {
  const [currentLine, setCurrentLine] = useState('');
  const [output, setOutput] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const handleRepositoryChange = useCallback(onRepositoryChange, [onRepositoryChange]);

  const executeCommand = async (command: string) => {
    if (!command.trim()) return;

    // Add command to output
    setOutput(prev => [...prev, `$ ${command}`]);

    try {
      console.log('Sending command:', command);
      const response = await GitApiService.executeCommand(command);
      console.log('Response received:', response);
      
      // Add response to output
      setOutput(prev => [...prev, response.output]);
      
      // Update repository state
      console.log('Updating repository state:', response.repositoryState);
      handleRepositoryChange(response.repositoryState);
      
    } catch (error) {
      console.error('Error executing command:', error);
      setOutput(prev => [...prev, `Error: ${error instanceof Error ? error.message : 'Unknown error'}`]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentLine.trim()) {
      executeCommand(currentLine);
      setCurrentLine('');
      // Scroll to bottom after adding output
      setTimeout(() => {
        if (outputRef.current) {
          outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
      }, 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      // Simple history - just focus input
      inputRef.current?.focus();
    }
  };

  return (
    <div className="h-full w-full bg-gray-900 text-green-400 font-mono rounded-lg flex flex-col" style={{ height: '300px' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <div className="text-sm text-gray-300">
          Git Terminal
        </div>
        <div className="flex space-x-1">
          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
          <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
        </div>
      </div>
      
      {/* Output area with custom scrollbar */}
      <div 
        ref={outputRef}
        className="flex-1 overflow-y-auto px-4 py-2 space-y-1 terminal-scrollbar"
        style={{ 
          maxHeight: 'calc(100% - 80px)',
          scrollbarWidth: 'thin',
          scrollbarColor: '#4a5568 #2d3748'
        }}
      >
        {output.map((line, index) => (
          <div key={index} className="whitespace-pre-wrap text-sm">
            {line}
          </div>
        ))}
      </div>
      
      {/* Input area - fixed at bottom */}
      <div className="px-4 py-2 bg-gray-800 border-t border-gray-700">
        <form onSubmit={handleSubmit} className="flex items-center">
          <span className="text-green-400 mr-2 text-sm">$</span>
          <input
            ref={inputRef}
            type="text"
            value={currentLine}
            onChange={(e) => setCurrentLine(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-green-400 outline-none text-sm"
            placeholder="Enter git command..."
            autoFocus
          />
        </form>
      </div>

      {/* Custom scrollbar styles */}
      <style jsx>{`
        .terminal-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        
        .terminal-scrollbar::-webkit-scrollbar-track {
          background: #2d3748;
          border-radius: 4px;
        }
        
        .terminal-scrollbar::-webkit-scrollbar-thumb {
          background: #4a5568;
          border-radius: 4px;
          border: 1px solid #2d3748;
        }
        
        .terminal-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #718096;
        }
        
        .terminal-scrollbar::-webkit-scrollbar-thumb:active {
          background: #a0aec0;
        }
        
        .terminal-scrollbar::-webkit-scrollbar-corner {
          background: #2d3748;
        }
      `}</style>
    </div>
  );
}
