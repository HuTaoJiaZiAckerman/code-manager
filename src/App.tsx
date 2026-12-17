import { useEffect, useState, useRef, useCallback } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { LoginPage } from './components/LoginPage';
import { TitleBar } from './components/TitleBar';
import { FileTree } from './components/FileTree';
import { LocalFileTree } from './components/LocalFileTree';
import { SearchPanel } from './components/SearchPanel';
import { Tabs } from './components/Tabs';
import { CodeEditor } from './components/CodeEditor';
import { PreviewPanel } from './components/PreviewPanel';
import { StatusBar } from './components/StatusBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import './App.css';
import './components/LocalMode.css';

function AppLayout() {
  const { 
    theme, showPreview, showSearch, markClean, activeTabId, toggleSearch, user,
    localMode, toggleLocalMode, setLocalRootPath,
    openFile
  } = useAppContext();
  const [previewWidth, setPreviewWidth] = useState(45);
  const [isDragging, setIsDragging] = useState(false);
  const editorAreaRef = useRef<HTMLDivElement>(null);
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (activeTabId) markClean(activeTabId);
      }
      if (e.ctrlKey && e.shiftKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        if (!showSearch) toggleSearch();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTabId, markClean, showSearch, toggleSearch]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!editorAreaRef.current) return;
      const rect = editorAreaRef.current.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      const percentage = ((rect.width - relativeX) / rect.width) * 100;
      setPreviewWidth(Math.max(20, Math.min(80, percentage)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  if (!user) {
    return <LoginPage onLogin={() => window.location.reload()} />;
  }

  return (
    <div className="app">
      <TitleBar />
      <div className="app-main">
        <div className="app-sidebar">
          {showSearch ? (
            <SearchPanel />
          ) : localMode ? (
            <div className="local-mode-container">
              <div className="local-mode-header">
                <button 
                  className="local-mode-toggle"
                  onClick={toggleLocalMode}
                  title="切换到数据库模式"
                >
                  ← 数据库模式
                </button>
                {directoryHandle && (
                  <button
                    className="local-mode-change"
                    onClick={async () => {
                      try {
                        const handle = await window.showDirectoryPicker();
                        setDirectoryHandle(handle);
                        setLocalRootPath(handle.name);
                      } catch (err) {
                        if (err instanceof Error && err.name !== 'AbortError') {
                          alert('选择文件夹失败: ' + err.message);
                        }
                      }
                    }}
                    title="更改文件夹"
                  >
                    📁 更改
                  </button>
                )}
              </div>
              {directoryHandle ? (
                <LocalFileTree 
                  directoryHandle={directoryHandle}
                  onFileSelect={async (handle, content) => {
                    // 打开本地文件，传入 content 和 fileHandle
                    openFile(handle.name, handle.name, content, handle);
                  }}
                />
              ) : (
                <div className="local-mode-empty">
                  <p>选择本地文件夹开始</p>
                  <button
                    className="local-mode-select"
                    onClick={async () => {
                      try {
                        const handle = await window.showDirectoryPicker();
                        setDirectoryHandle(handle);
                        setLocalRootPath(handle.name);
                      } catch (err) {
                        if (err instanceof Error && err.name !== 'AbortError') {
                          alert('选择文件夹失败: ' + err.message);
                        }
                      }
                    }}
                  >
                    选择文件夹
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="database-mode-container">
              <div className="database-mode-header">
                <button 
                  className="database-mode-toggle"
                  onClick={toggleLocalMode}
                  title="切换到本地文件模式"
                >
                  📁 本地文件模式
                </button>
              </div>
              <FileTree />
            </div>
          )}
        </div>
        <div className="app-content">
          <Tabs />
          <div className="app-editor-area" ref={editorAreaRef}>
            <div className="app-editor-pane" style={{ width: showPreview ? `${100 - previewWidth}%` : '100%' }}>
              <CodeEditor />
            </div>
            {showPreview && (
              <>
                <div 
                  className={`vertical-split-bar ${isDragging ? 'dragging' : ''}`}
                  onMouseDown={handleMouseDown}
                >
                  <div className="split-bar-handle">
                    <div className="handle-dot"></div>
                    <div className="handle-dot"></div>
                    <div className="handle-dot"></div>
                  </div>
                </div>
                <div className="app-preview-pane" style={{ width: `${previewWidth}%` }}>
                  <PreviewPanel />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <StatusBar />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppLayout />
      </AppProvider>
    </ErrorBoundary>
  );
}
