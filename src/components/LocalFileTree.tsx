import { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import './LocalFileTree.css';

interface FileHandle {
  name: string;
  kind: 'file' | 'directory';
  handle: FileSystemHandle;
  children?: FileHandle[];
  expanded?: boolean;
}

interface LocalFileTreeProps {
  directoryHandle: FileSystemDirectoryHandle | null;
  onFileSelect: (handle: FileSystemFileHandle, content: string) => void;
}

export function LocalFileTree({ directoryHandle, onFileSelect }: LocalFileTreeProps) {
  const { activeFile } = useAppContext();
  const [tree, setTree] = useState<FileHandle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (directoryHandle) {
      loadDirectory(directoryHandle);
    } else {
      setTree([]);
    }
  }, [directoryHandle]);

  const loadDirectory = async (dirHandle: FileSystemDirectoryHandle) => {
    setLoading(true);
    setError('');
    try {
      // 先清空，确保完全替换
      setTree([]);
      
      const items: FileHandle[] = [];
      const seen = new Set<string>();
      for await (const [name, handle] of dirHandle.entries()) {
        if (seen.has(name)) continue;
        seen.add(name);
        items.push({
          name,
          kind: handle.kind,
          handle,
          children: handle.kind === 'directory' ? [] : undefined,
          expanded: false
        });
      }
      // 文件夹排在前面，然后按名称排序
      items.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      
      // 使用 setTimeout 确保在下一个事件循环中更新，避免批量更新问题
      setTimeout(() => {
        setTree(items);
      }, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : '读取目录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (node: FileHandle) => {
    if (node.kind === 'file') {
      // 打开文件
      try {
        const fileHandle = node.handle as FileSystemFileHandle;
        const file = await fileHandle.getFile();
        const content = await file.text();
        onFileSelect(fileHandle, content);
      } catch (err) {
        alert(err instanceof Error ? err.message : '读取文件失败');
      }
      return;
    }

    if (node.expanded) {
      // 折叠
      setTree(prev => prev.map(n => 
        n.name === node.name ? { ...n, expanded: false } : n
      ));
    } else {
      // 展开 - 加载子目录
      try {
        const dirHandle = node.handle as FileSystemDirectoryHandle;
        const children: FileHandle[] = [];
        for await (const [name, handle] of dirHandle.entries()) {
          children.push({
            name,
            kind: handle.kind,
            handle,
            children: handle.kind === 'directory' ? [] : undefined,
            expanded: false
          });
        }
        children.sort((a, b) => {
          if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
        setTree(prev => prev.map(n => 
          n.name === node.name ? { ...n, expanded: true, children } : n
        ));
      } catch (err) {
        setError(err instanceof Error ? err.message : '读取子目录失败');
      }
    }
  };

  const [newFileName, setNewFileName] = useState('');
  const [showNewFileInput, setShowNewFileInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const newFileInputRef = useRef<HTMLInputElement>(null);
  const newFolderInputRef = useRef<HTMLInputElement>(null);

  const handleNewFileClick = () => {
    setNewFileName('');
    setShowNewFileInput(true);
    setTimeout(() => newFileInputRef.current?.focus(), 0);
  };

  const handleNewFileConfirm = async () => {
    if (!newFileName.trim() || !directoryHandle) {
      setShowNewFileInput(false);
      return;
    }
    const name = newFileName.trim();
    setShowNewFileInput(false);
    try {
      await directoryHandle.getFileHandle(name, { create: true });
      await loadDirectory(directoryHandle);
    } catch (err: any) {
      alert(err.message || '创建文件失败');
    }
  };

  const handleNewFolderClick = () => {
    setNewFolderName('');
    setShowNewFolderInput(true);
    setTimeout(() => newFolderInputRef.current?.focus(), 0);
  };

  const handleNewFolderConfirm = async () => {
    if (!newFolderName.trim() || !directoryHandle) {
      setShowNewFolderInput(false);
      return;
    }
    const name = newFolderName.trim();
    setShowNewFolderInput(false);
    try {
      await directoryHandle.getDirectoryHandle(name, { create: true });
      await loadDirectory(directoryHandle);
    } catch (err: any) {
      alert(err.message || '创建文件夹失败');
    }
  };

  const handleDelete = async (node: FileHandle) => {
    if (!confirm(`确定删除 "${node.name}" 吗？`) || !directoryHandle) return;

    try {
      await directoryHandle.removeEntry(node.name, { recursive: node.kind === 'directory' });
      await loadDirectory(directoryHandle);
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  };

  const handleRename = async (node: FileHandle) => {
    const newName = prompt('新名称:', node.name);
    if (!newName?.trim() || newName === node.name || !directoryHandle) return;

    try {
      // File System Access API 不直接支持重命名，需要复制后删除
      alert('重命名功能暂不支持，请手动操作');
    } catch (err) {
      alert(err instanceof Error ? err.message : '重命名失败');
    }
  };

  if (loading) {
    return <div className="local-file-tree loading">加载中...</div>;
  }

  if (error) {
    return <div className="local-file-tree error">错误：{error}</div>;
  }

  return (
    <div className="local-file-tree">
      <div className="local-file-tree-header">
        <span className="local-file-tree-title">本地文件</span>
        <div className="local-file-tree-actions">
          {showNewFileInput ? (
            <input
              ref={newFileInputRef}
              className="inline-name-input"
              value={newFileName}
              onChange={e => setNewFileName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleNewFileConfirm();
                if (e.key === 'Escape') setShowNewFileInput(false);
              }}
              onBlur={handleNewFileConfirm}
              placeholder="文件名"
            />
          ) : (
            <button onClick={handleNewFileClick} title="新建文件">📄</button>
          )}
          {showNewFolderInput ? (
            <input
              ref={newFolderInputRef}
              className="inline-name-input"
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleNewFolderConfirm();
                if (e.key === 'Escape') setShowNewFolderInput(false);
              }}
              onBlur={handleNewFolderConfirm}
              placeholder="文件夹名"
            />
          ) : (
            <button onClick={handleNewFolderClick} title="新建文件夹">📁</button>
          )}
        </div>
      </div>
      <div className="local-file-tree-content">
        {tree.map(node => (
          <TreeNodeItem
            key={node.name}
            node={node}
            depth={0}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onRename={handleRename}
            activePath={activeFile?.id}
          />
        ))}
      </div>
    </div>
  );
}

interface TreeNodeItemProps {
  node: FileHandle;
  depth: number;
  onToggle: (node: FileHandle) => void;
  onDelete: (node: FileHandle) => void;
  onRename: (node: FileHandle) => void;
  activePath?: string;
}

function TreeNodeItem({ node, depth, onToggle, onDelete, onRename, activePath }: TreeNodeItemProps) {
  const [showActions, setShowActions] = useState(false);
  const isActive = activePath === node.name;

  const getIcon = () => {
    if (node.kind === 'directory') return '📁';
    const ext = node.name.split('.').pop()?.toLowerCase();
    const icons: Record<string, string> = {
      js: '📜', ts: '📘', jsx: '⚛️', tsx: '⚛️',
      html: '🌐', css: '🎨', json: '📋',
      py: '🐍', md: '📝', cpp: '⚙️', c: '⚙️',
      txt: '📄'
    };
    return icons[ext || ''] || '📄';
  };

  return (
    <div className="tree-node-wrapper">
      <div
        className={`tree-node ${isActive ? 'active' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onToggle(node)}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {node.kind === 'directory' && (
          <span className="tree-node-chevron">
            {node.expanded ? '▼' : '▶'}
          </span>
        )}
        {node.kind !== 'directory' && <span className="tree-node-indent" />}
        <span className="tree-node-icon">{getIcon()}</span>
        <span className="tree-node-name">{node.name}</span>
        {showActions && (
          <div className="tree-node-actions" onClick={e => e.stopPropagation()}>
            <button onClick={() => onRename(node)} title="重命名">✏️</button>
            <button onClick={() => onDelete(node)} title="删除">🗑️</button>
          </div>
        )}
      </div>
      {node.kind === 'directory' && node.expanded && node.children && (
        <div className="tree-node-children">
          {node.children.map(child => (
            <TreeNodeItem
              key={child.name}
              node={child}
              depth={depth + 1}
              onToggle={onToggle}
              onDelete={onDelete}
              onRename={onRename}
              activePath={activePath}
            />
          ))}
        </div>
      )}
    </div>
  );
}
