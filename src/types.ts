export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  content?: string;
  path?: string; // 本地文件路径
  fileHandle?: FileSystemFileHandle; // 本地文件句柄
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
