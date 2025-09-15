import { GitCommandRequest, GitCommandResponse, RepositoryState } from '@/types/git';

const API_BASE_URL = 'http://localhost:8001';

export class GitApiService {
  static async executeCommand(command: string): Promise<GitCommandResponse> {
    const response = await fetch(`${API_BASE_URL}/git/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ command } as GitCommandRequest),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  static async getRepositoryState(): Promise<RepositoryState> {
    const response = await fetch(`${API_BASE_URL}/git/state`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }
}
