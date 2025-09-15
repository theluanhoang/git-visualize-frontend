'use client';

import { useEffect, useRef, useCallback } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { GitApiService } from '@/services/git-api';
import { RepositoryState } from '@/types/git';

interface TerminalProps {
  onRepositoryChange: (state: RepositoryState) => void;
}

export default function Terminal({ onRepositoryChange }: TerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const currentLineRef = useRef('');

  const handleRepositoryChange = useCallback(onRepositoryChange, [onRepositoryChange]);

  useEffect(() => {
    if (!terminalRef.current) return;

    const terminal = new XTerm({
      theme: {
        background: '#1a1a1a',
        foreground: '#ffffff',
        cursor: '#ffffff',
      },
      fontSize: 14,
      fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
      cursorBlink: true,
      allowTransparency: true,
    });

    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = terminal;

    // Initial prompt
    terminal.writeln('Git Visualized Engine');
    terminal.writeln('Type git commands to see the visualization!');
    terminal.writeln('');
    terminal.write('$ ');

    // Handle input
    terminal.onData(async (data) => {
      const code = data.charCodeAt(0);

      if (code === 13) { // Enter
        terminal.writeln('');
        
        if (currentLineRef.current.trim()) {
          const command = currentLineRef.current.trim();
          
          try {
            console.log('Sending command:', command);
            const response = await GitApiService.executeCommand(command);
            console.log('Response received:', response);
            
            // Display output
            terminal.writeln(response.output);
            
            // Update repository state
            console.log('Updating repository state:', response.repositoryState);
            handleRepositoryChange(response.repositoryState);
            
          } catch (error) {
            console.error('Error executing command:', error);
            terminal.writeln(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
        }
        
        currentLineRef.current = '';
        terminal.write('$ ');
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

    // Handle window resize
    const handleResize = () => {
      fitAddon.fit();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      terminal.dispose();
    };
  }, [handleRepositoryChange]);

  return (
    <div className="h-full w-full">
      <div 
        ref={terminalRef} 
        className="h-full w-full"
        style={{ minHeight: '400px' }}
      />
    </div>
  );
}
