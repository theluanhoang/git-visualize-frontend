'use client';

import { Commit } from '@/types/git';
import { X } from 'lucide-react';

interface CommitModalProps {
  commit: Commit | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function CommitModal({ commit, isOpen, onClose }: CommitModalProps) {
  if (!isOpen || !commit) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">Commit Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-gray-700">Commit ID:</label>
            <p className="text-sm text-gray-900 font-mono bg-gray-100 p-2 rounded">
              {commit.id}
            </p>
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Message:</label>
            <p className="text-sm text-gray-900 bg-gray-100 p-2 rounded">
              {commit.message}
            </p>
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Author:</label>
            <p className="text-sm text-gray-900 bg-gray-100 p-2 rounded">
              {commit.author}
            </p>
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Date:</label>
            <p className="text-sm text-gray-900 bg-gray-100 p-2 rounded">
              {new Date(commit.timestamp).toLocaleString()}
            </p>
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Branch:</label>
            <p className="text-sm text-gray-900 bg-gray-100 p-2 rounded">
              {commit.branch}
            </p>
          </div>
          
          {commit.parentIds.length > 0 && (
            <div>
              <label className="text-sm font-medium text-gray-700">Parent Commits:</label>
              <div className="text-sm text-gray-900 bg-gray-100 p-2 rounded">
                {commit.parentIds.map((parentId, index) => (
                  <span key={parentId} className="font-mono">
                    {parentId.substring(0, 7)}
                    {index < commit.parentIds.length - 1 && ', '}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
