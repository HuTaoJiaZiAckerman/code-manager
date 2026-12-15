import type { FileNode } from '../types';

let counter = Date.now();

export function generateId(): string {
  return `id-${++counter}`;
}

export function getFileExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot > 0 ? filename.slice(dot + 1).toLowerCase() : '';
}

const extLanguageMap: Record<string, string> = {
  js: 'javascript', jsx: 'javascript',
  ts: 'typescript', tsx: 'typescript',
  html: 'html', htm: 'html',
  css: 'css', scss: 'scss', less: 'less',
  json: 'json',
  md: 'markdown', markdown: 'markdown',
  py: 'python',
  java: 'java',
  c: 'c', cpp: 'cpp', h: 'c', hpp: 'cpp',
  cs: 'csharp',
  go: 'go',
  rs: 'rust',
  rb: 'ruby',
  php: 'php',
  sql: 'sql',
  xml: 'xml',
  yaml: 'yaml', yml: 'yaml',
  sh: 'shell', bash: 'shell',
  dockerfile: 'dockerfile',
  txt: 'plaintext',
};

export function getLanguageFromFilename(filename: string): string {
  const ext = getFileExtension(filename);
  if (extLanguageMap[ext]) return extLanguageMap[ext];
  if (filename.toLowerCase() === 'dockerfile') return 'dockerfile';
  if (filename.toLowerCase() === 'makefile') return 'makefile';
  return 'plaintext';
}

export function findFileById(nodes: FileNode[], id: string): FileNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findFileById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function findParentArray(nodes: FileNode[], id: string): FileNode[] | null {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === id) return nodes;
    if (nodes[i].children) {
      const found = findParentArray(nodes[i].children!, id);
      if (found) return found;
    }
  }
  return null;
}

export function updateFileContent(nodes: FileNode[], id: string, content: string): FileNode[] {
  return nodes.map(node => {
    if (node.id === id) return { ...node, content };
    if (node.children) return { ...node, children: updateFileContent(node.children, id, content) };
    return node;
  });
}

export function addNode(nodes: FileNode[], parentId: string | null, newNode: FileNode): FileNode[] {
  if (!parentId) return [...nodes, newNode];
  return nodes.map(node => {
    if (node.id === parentId && node.type === 'folder') {
      return { ...node, children: [...(node.children || []), newNode] };
    }
    if (node.children) return { ...node, children: addNode(node.children, parentId, newNode) };
    return node;
  });
}

export function removeNode(nodes: FileNode[], id: string): FileNode[] {
  return nodes
    .filter(node => node.id !== id)
    .map(node => {
      if (node.children) return { ...node, children: removeNode(node.children, id) };
      return node;
    });
}

export function renameNode(nodes: FileNode[], id: string, newName: string): FileNode[] {
  return nodes.map(node => {
    if (node.id === id) return { ...node, name: newName };
    if (node.children) return { ...node, children: renameNode(node.children, id, newName) };
    return node;
  });
}

export function collectFiles(nodes: FileNode[]): FileNode[] {
  const result: FileNode[] = [];
  for (const node of nodes) {
    if (node.type === 'file') result.push(node);
    if (node.children) result.push(...collectFiles(node.children));
  }
  return result;
}

export function sortNodes(nodes: FileNode[]): FileNode[] {
  return [...nodes].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name);
  }).map(node => {
    if (node.children) return { ...node, children: sortNodes(node.children) };
    return node;
  });
}
