export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  content?: string;
}

export interface Tab {
  id: string;
  name: string;
  isDirty: boolean;
}

export interface SearchResult {
  file: FileNode;
  line: number;
  column: number;
  text: string;
}

export type Theme = 'dark' | 'light';
