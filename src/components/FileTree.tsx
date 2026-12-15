import { useState, useRef, type KeyboardEvent } from 'react';
import { useAppContext } from '../context/AppContext';
import type { FileNode } from '../types';
import './FileTree.css';

interface FileTreeItemProps {
  node: FileNode;
  depth: number;
}

function FileTreeItem({ node, depth }: FileTreeItemProps) {
  const { openFile, openFileWithPreview, deleteNode, renameNode, createFile, createFolder, activeTabId } = useAppContext();
  const [expanded, setExpanded] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(node.name);
  const [showActions, setShowActions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDoubleClick = () => {
    if (node.type === 'file') {
      const ext = node.name.split('.').pop()?.toLowerCase();
      if (ext === 'md' || ext === 'markdown' || ext === 'cpp' || ext === 'c++' || ext === 'cc' || ext === 'cxx' || ext === 'c') {
        openFileWithPreview(node.id);
      } else {
        openFile(node.id);
      }
    }
  };

  const handleRenameStart = () => {
    setRenaming(true);
    setNewName(node.name);
    setShowActions(false);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const handleRenameConfirm = () => {
    if (newName.trim() && newName !== node.name) {
      renameNode(node.id, newName.trim());
    }
    setRenaming(false);
  };

  const handleRenameKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') handleRenameConfirm();
    if (e.key === 'Escape') setRenaming(false);
  };

  const handleDelete = () => {
    if (confirm(`确定删除 "${node.name}" 吗？`)) {
      deleteNode(node.id);
    }
    setShowActions(false);
  };

  const handleNewFile = async () => {
    const name = prompt('文件名:');
    if (name?.trim()) {
      try {
        const id = await createFile(node.id, name.trim());
        openFile(id, name.trim());
      } catch (err) {
        alert('创建文件失败: ' + (err instanceof Error ? err.message : '未知错误'));
      }
    }
    setShowActions(false);
  };

  const handleNewFolder = async () => {
    const name = prompt('文件夹名:');
    if (name?.trim()) {
      try {
        await createFolder(node.id, name.trim());
      } catch (err) {
        alert('创建文件夹失败: ' + (err instanceof Error ? err.message : '未知错误'));
      }
    }
    setShowActions(false);
  };

  const isActive = node.type === 'file' && node.id === activeTabId;

  const getIcon = () => {
    if (node.type === 'folder') {
      return expanded ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v0z" />
          <line x1="9" y1="14" x2="15" y2="14" />
        </svg>
      );
    }
    const ext = node.name.split('.').pop()?.toLowerCase();
    const colors: Record<string, string> = {
      js: '#f7df1e', ts: '#3178c6', jsx: '#61dafb', tsx: '#61dafb',
      html: '#e34f26', css: '#1572b6', json: '#cbcb41',
      py: '#3776ab', md: '#083fa1',
    };
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={colors[ext || ''] || 'var(--text-secondary)'} strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    );
  };

  return (
    <div className="tree-item-wrapper">
      <div
        className={`tree-item ${isActive ? 'active' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          if (node.type === 'folder') {
            setExpanded(!expanded);
          } else {
            const ext = node.name.split('.').pop()?.toLowerCase();
            if (ext === 'md' || ext === 'markdown' || ext === 'cpp' || ext === 'c++' || ext === 'cc' || ext === 'cxx' || ext === 'c') {
              openFileWithPreview(node.id);
            } else {
              openFile(node.id);
            }
          }
        }}
        onDoubleClick={handleDoubleClick}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {node.type === 'folder' && (
          <svg className={`tree-chevron ${expanded ? 'expanded' : ''}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        )}
        {node.type !== 'folder' && <span className="tree-indent" />}
        {getIcon()}
        {renaming ? (
          <input
            ref={inputRef}
            className="tree-rename-input"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onBlur={handleRenameConfirm}
            onKeyDown={handleRenameKey}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <span className="tree-item-name">{node.name}</span>
        )}
        {showActions && !renaming && (
          <div className="tree-item-actions" onClick={e => e.stopPropagation()}>
            {node.type === 'folder' && (
              <>
                <button onClick={handleNewFile} title="新建文件">+</button>
                <button onClick={handleNewFolder} title="新建文件夹">📁</button>
              </>
            )}
            <button onClick={handleRenameStart} title="重命名">✏️</button>
            <button onClick={handleDelete} title="删除">🗑</button>
          </div>
        )}
      </div>
      {node.type === 'folder' && expanded && node.children && (
        <div className="tree-children">
          {node.children.map(child => (
            <FileTreeItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree() {
  const { files, createFile, createFolder, importFile, openFile } = useAppContext();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleNewFile = async () => {
    const name = prompt('文件名:');
    if (name?.trim()) {
      try {
        const id = await createFile(null, name.trim());
        openFile(id, name.trim());
      } catch (err) {
        alert('创建文件失败: ' + (err instanceof Error ? err.message : '未知错误'));
      }
    }
  };

  const handleNewFolder = async () => {
    const name = prompt('文件夹名:');
    if (name?.trim()) {
      try {
        await createFolder(null, name.trim());
      } catch (err) {
        alert('创建文件夹失败: ' + (err instanceof Error ? err.message : '未知错误'));
      }
    }
  };

  const handleImportFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const reader = new FileReader();
      reader.onload = () => {
        importFile(file.name, reader.result as string, null);
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  return (
    <div className="file-tree">
      <div className="file-tree-header">
        <span className="file-tree-title">文件</span>
        <div className="file-tree-actions">
          <button onClick={handleNewFile} title="新建文件">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="11" x2="12" y2="17" />
              <line x1="9" y1="14" x2="15" y2="14" />
            </svg>
          </button>
          <button onClick={handleNewFolder} title="新建文件夹">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              <line x1="12" y1="11" x2="12" y2="17" />
              <line x1="9" y1="14" x2="15" y2="14" />
            </svg>
          </button>
          <button onClick={() => fileInputRef.current?.click()} title="导入文件">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </button>
        </div>
      </div>
      <div className="file-tree-content">
        {files.map(node => (
          <FileTreeItem key={node.id} node={node} depth={0} />
        ))}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={handleImportFiles}
      />
    </div>
  );
}
