export interface Commit {
  id: string;
  message: string;
  author: string;
  timestamp: Date;
  parentIds: string[];
  branch: string;
}

export interface Branch {
  name: string;
  commitId: string;
}

export interface RepositoryState {
  commits: Commit[];
  branches: Branch[];
  currentBranch: string;
  head: string;
}

export interface GitCommandRequest {
  command: string;
}

export interface GitCommandResponse {
  success: boolean;
  output: string;
  repositoryState: RepositoryState;
}

export interface CommitNode {
  id: string;
  x: number;
  y: number;
  commit: Commit;
  level: number;
}
