import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { FileNode, Tab, Theme, SearchResult } from '../types';
import {
  generateId, findFileById, updateFileContent,
  addNode, removeNode, renameNode, collectFiles, sortNodes,
} from '../hooks/fileUtils';
import * as api from '../api';

interface AppContextValue {
  files: FileNode[];
  tabs: Tab[];
  activeTabId: string | null;
  theme: Theme;
  showPreview: boolean;
  showSearch: boolean;
  activeFile: FileNode | null;
  user: { id: number; username: string } | null;
  
  // 本地文件模式
  localMode: boolean;
  localRootPath: string | null;

  createFile: (parentId: string | null, name: string) => Promise<string>;
  createFolder: (parentId: string | null, name: string) => Promise<string>;
  deleteNode: (id: string) => Promise<void>;
  renameNode: (id: string, newName: string) => Promise<void>;
  updateContent: (id: string, content: string) => void;
  saveFile: (id: string) => Promise<void>;

  openFile: (id: string, name?: string, content?: string, fileHandle?: FileSystemFileHandle) => void;
  openFileWithPreview: (id: string, name?: string, content?: string, fileHandle?: FileSystemFileHandle) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  markClean: (id: string) => void;

  setTheme: (t: Theme) => void;
  togglePreview: () => void;
  toggleSearch: () => void;
  toggleLocalMode: () => void;
  setLocalRootPath: (path: string | null) => void;

  searchAll: (query: string, regex: boolean) => SearchResult[];
  importFile: (name: string, content: string, parentId: string | null) => void;

  logout: () => void;
  refreshFiles: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('code-manager-theme') as Theme) || 'dark';
  });
  const [showPreview, setShowPreview] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [user, setUser] = useState(api.getUser());
  const [, setLocalChanges] = useState<Map<string, string>>(new Map());
  const localChangesRef = useRef<Map<string, string>>(new Map());
  const [localMode, setLocalMode] = useState(false);
  const [localRootPath, setLocalRootPath] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem('code-manager-theme', theme); }, [theme]);

  const refreshFiles = useCallback(async () => {
    if (!api.getToken()) return;
    try {
      const data = await api.fetchFiles();
      setFiles(sortNodes(data));
    } catch (err) {
      console.error('Failed to load files:', err);
    }
  }, []);

  useEffect(() => {
    if (user) {
      refreshFiles();
    } else {
      setFiles([]);
      setTabs([]);
      setActiveTabId(null);
    }
  }, [user, refreshFiles]);

  const activeFile = activeTabId ? findFileById(files, activeTabId) : null;

  const createFile = useCallback(async (parentId: string | null, name: string) => {
    // 检查同名文件，自动重命名
    const allFiles = collectFiles(files);
    let finalName = name;
    let counter = 1;
    
    while (allFiles.some(f => f.name === finalName)) {
      const dotIndex = name.lastIndexOf('.');
      if (dotIndex > 0) {
        const baseName = name.substring(0, dotIndex);
        const ext = name.substring(dotIndex);
        finalName = `${baseName}(${counter})${ext}`;
      } else {
        finalName = `${name}(${counter})`;
      }
      counter++;
    }
    
    const id = generateId();
    await api.createFile({ id, name: finalName, type: 'file', content: '', parentId });
    setFiles(prev => addNode(prev, parentId, { id, name: finalName, type: 'file', content: '' }));
    return id;
  }, [files]);

  const createFolder = useCallback(async (parentId: string | null, name: string) => {
    const id = generateId();
    await api.createFile({ id, name, type: 'folder', parentId });
    setFiles(prev => addNode(prev, parentId, { id, name, type: 'folder', children: [] }));
    return id;
  }, []);

  const deleteNode = useCallback(async (id: string) => {
    await api.deleteFile(id);
    setFiles(prev => removeNode(prev, id));
    setTabs(prev => prev.filter(t => t.id !== id));
    setActiveTabId(prev => {
      if (prev !== id) return prev;
      const next = tabs.filter(t => t.id !== id);
      if (next.length === 0) return null;
      const idx = tabs.findIndex(t => t.id === id);
      if (idx >= next.length) return next[next.length - 1].id;
      return next[idx].id;
    });
  }, [tabs]);

  const doRenameNode = useCallback(async (id: string, newName: string) => {
    await api.updateFile(id, { name: newName });
    setFiles(prev => renameNode(prev, id, newName));
    setTabs(prev => prev.map(t => t.id === id ? { ...t, name: newName } : t));
  }, []);

  const updateContent = useCallback((id: string, content: string) => {
    console.log('[updateContent] id:', id, 'content length:', content.length);
    setFiles(prev => updateFileContent(prev, id, content));
    setTabs(prev => prev.map(t => t.id === id ? { ...t, isDirty: true } : t));
    setLocalChanges(prev => {
      const next = new Map(prev);
      next.set(id, content);
      return next;
    });
    localChangesRef.current.set(id, content);
    console.log('[updateContent] localChangesRef updated, size:', localChangesRef.current.size);
  }, []);

  const saveFile = useCallback(async (id: string) => {
    const content = localChangesRef.current.get(id);
    console.log('[saveFile] id:', id, 'content from ref:', content ? content.length : 'undefined');
    
    // 检查是否是本地文件
    const file = findFileById(files, id);
    const isLocalFile = file && file.fileHandle;
    
    if (content !== undefined) {
      try {
        if (isLocalFile && file!.fileHandle) {
          // 使用 File System Access API 保存到本地文件
          const writable = await file.fileHandle.createWritable();
          await writable.write(content);
          await writable.close();
          console.log('[saveFile] Local file saved via File System Access API');
        } else {
          // 保存到数据库
          await api.updateFile(id, { content });
          console.log('[saveFile] Database file saved');
        }
        localChangesRef.current.delete(id);
        setLocalChanges(prev => {
          const next = new Map(prev);
          next.delete(id);
          return next;
        });
      } catch (err) {
        console.error('[saveFile] Save failed:', err);
        alert('保存失败: ' + (err instanceof Error ? err.message : '未知错误'));
      }
    } else {
      console.log('[saveFile] No content to save');
    }
    setTabs(prev => prev.map(t => t.id === id ? { ...t, isDirty: false } : t));
  }, [files]);

  const openFile = useCallback((id: string, name?: string, content?: string, fileHandle?: FileSystemFileHandle) => {
    const file = findFileById(files, id);
    const fileName = name || file?.name;
    const fileContent = content || file?.content || '';
    
    if (!fileName) return;
    
    // 如果文件不在 files 中（本地文件模式），添加进去
    if (!file) {
      const localFileNode: FileNode = {
        id,
        name: fileName,
        type: 'file',
        content: fileContent,
        fileHandle
      };
      setFiles(prev => [...prev, localFileNode]);
    } else if (fileHandle && !file.fileHandle) {
      // 更新已有文件的 fileHandle
      setFiles(prev => prev.map(f => f.id === id ? { ...f, fileHandle } : f));
    }
    
    setTabs(prev => {
      if (prev.some(t => t.id === id)) return prev;
      return [...prev, { id, name: fileName, isDirty: false }];
    });
    setActiveTabId(id);
  }, [files]);

  const openFileWithPreview = useCallback((id: string, name?: string, content?: string, fileHandle?: FileSystemFileHandle) => {
    const file = findFileById(files, id);
    const fileName = name || file?.name;
    const fileContent = content || file?.content || '';
    
    if (!fileName) return;
    
    // 如果文件不在 files 中（本地文件模式），添加进去
    if (!file) {
      const localFileNode: FileNode = {
        id,
        name: fileName,
        type: 'file',
        content: fileContent,
        fileHandle
      };
      setFiles(prev => [...prev, localFileNode]);
    } else if (fileHandle && !file.fileHandle) {
      // 更新已有文件的 fileHandle
      setFiles(prev => prev.map(f => f.id === id ? { ...f, fileHandle } : f));
    }
    
    setTabs(prev => {
      if (prev.some(t => t.id === id)) return prev;
      return [...prev, { id, name: fileName, isDirty: false }];
    });
    setActiveTabId(id);
    setShowPreview(true);
  }, [files]);

  const closeTab = useCallback((id: string) => {
    setTabs(prev => prev.filter(t => t.id !== id));
    setActiveTabId(prev => {
      if (prev !== id) return prev;
      const next = tabs.filter(t => t.id !== id);
      if (next.length === 0) return null;
      const idx = tabs.findIndex(t => t.id === id);
      if (idx >= next.length) return next[next.length - 1].id;
      return next[idx].id;
    });
  }, [tabs]);

  const markClean = useCallback((id: string) => {
    saveFile(id);
  }, [saveFile]);

  const searchAll = useCallback((query: string, regex: boolean): SearchResult[] => {
    if (!query) return [];
    const allFiles = collectFiles(files);
    const results: SearchResult[] = [];
    for (const file of allFiles) {
      if (!file.content) continue;
      const lines = file.content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        try {
          if (regex) {
            const re = new RegExp(query, 'gi');
            let m: RegExpExecArray | null;
            while ((m = re.exec(lines[i])) !== null) {
              results.push({ file, line: i + 1, column: m.index + 1, text: lines[i].trim() });
              if (!re.global) break;
            }
          } else {
            const lower = lines[i].toLowerCase();
            const q = query.toLowerCase();
            let start = 0;
            while (true) {
              const idx = lower.indexOf(q, start);
              if (idx === -1) break;
              results.push({ file, line: i + 1, column: idx + 1, text: lines[i].trim() });
              start = idx + 1;
            }
          }
        } catch { break; }
      }
    }
    return results;
  }, [files]);

  const importFile = useCallback((name: string, content: string, parentId: string | null) => {
    const id = generateId();
    api.createFile({ id, name, type: 'file', content, parentId });
    setFiles(prev => addNode(prev, parentId, { id, name, type: 'file', content }));
  }, []);

  const logout = useCallback(() => {
    api.logout();
    setUser(null);
    setFiles([]);
    setTabs([]);
    setActiveTabId(null);
    setLocalChanges(new Map());
  }, []);

  const togglePreview = useCallback(() => setShowPreview(p => !p), []);
  const toggleSearch = useCallback(() => setShowSearch(p => !p), []);
  const toggleLocalMode = useCallback(() => setLocalMode(m => !m), []);
  const doSetLocalRootPath = useCallback((path: string | null) => setLocalRootPath(path), []);

  return (
    <AppContext.Provider value={{
      files, tabs, activeTabId, theme, showPreview, showSearch, activeFile, user,
      localMode, localRootPath,
      createFile, createFolder, deleteNode, renameNode: doRenameNode, updateContent, saveFile,
      openFile, openFileWithPreview, closeTab, setActiveTab: setActiveTabId, markClean,
      setTheme, togglePreview, toggleSearch, toggleLocalMode, setLocalRootPath: doSetLocalRootPath,
      searchAll, importFile,
      logout, refreshFiles,
    }}>
      {children}
    </AppContext.Provider>
  );
}
