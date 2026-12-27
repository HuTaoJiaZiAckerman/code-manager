import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { marked } from 'marked';
import { useAppContext } from '../context/AppContext';
import { getFileExtension } from '../hooks/fileUtils';
import { compileCpp, type CompileResult } from '../api';
import './PreviewPanel.css';

function buildPreviewHtml(content: string, ext: string, theme: string): string {
  const isDark = theme === 'dark';
  const bg = isDark ? '#1e1e2e' : '#ffffff';
  const text = isDark ? '#cdd6f4' : '#1d1d1f';
  const border = isDark ? '#313244' : '#e0e0e0';
  const codeBg = isDark ? '#313244' : '#f5f5f5';
  const preBg = isDark ? '#181825' : '#f0f0f0';
  const linkColor = isDark ? '#89b4fa' : '#0066cc';
  const quoteBg = isDark ? '#181825' : '#f8f9fa';
  const quoteText = isDark ? '#a6adc8' : '#666666';
  const thBg = isDark ? '#181825' : '#f5f5f5';

  if (ext === 'html' || ext === 'htm') return content;
  if (ext === 'js' || ext === 'javascript' || ext === 'ts') {
    return `<!DOCTYPE html>
<html><head><style>
body { font-family: Consolas, 'Courier New', monospace; padding: 16px; background: ${bg}; color: ${text}; }
.log { margin: 2px 0; padding: 2px 0; }
.error { color: #f38ba8; }
.info { color: #89dceb; }
</style></head><body>
<script>
(function() {
  const orig = {};
  ['log','warn','error','info'].forEach(m => {
    orig[m] = console[m].bind(console);
    console[m] = function(...args) {
      const div = document.createElement('div');
      div.className = 'log ' + (m === 'error' ? 'error' : m === 'info' ? 'info' : '');
      div.textContent = args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ');
      document.body.appendChild(div);
      orig[m](...args);
    };
  });
  window.onerror = function(msg) {
    const div = document.createElement('div');
    div.className = 'log error';
    div.textContent = msg;
    document.body.appendChild(div);
  };
})();
try {
${content}
} catch(e) {
  console.error(e.message);
}
</script></body></html>`;
  }
  if (ext === 'md' || ext === 'markdown') {
    const html = marked.parse(content, { async: false }) as string;
    return `<!DOCTYPE html>
<html><head><style>
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', sans-serif;
  padding: 24px;
  max-width: 800px;
  margin: 0 auto;
  line-height: 1.6;
  color: ${text};
  background: ${bg};
}
h1, h2, h3, h4, h5, h6 { margin-top: 24px; margin-bottom: 16px; font-weight: 600; }
h1 { font-size: 2em; border-bottom: 1px solid ${border}; padding-bottom: 8px; }
h2 { font-size: 1.5em; border-bottom: 1px solid ${border}; padding-bottom: 6px; }
p { margin: 12px 0; }
code {
  background: ${codeBg};
  padding: 2px 6px;
  border-radius: 4px;
  font-family: Consolas, 'Courier New', monospace;
  font-size: 0.9em;
}
pre {
  background: ${preBg};
  padding: 16px;
  border-radius: 8px;
  overflow-x: auto;
  border: 1px solid ${border};
}
pre code { background: none; padding: 0; }
a { color: ${linkColor}; text-decoration: none; }
a:hover { text-decoration: underline; }
blockquote {
  border-left: 4px solid ${linkColor};
  margin: 16px 0;
  padding: 8px 16px;
  background: ${quoteBg};
  color: ${quoteText};
}
ul, ol { padding-left: 24px; }
li { margin: 4px 0; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; }
th, td { border: 1px solid ${border}; padding: 8px 12px; text-align: left; }
th { background: ${thBg}; font-weight: 600; }
img { max-width: 100%; border-radius: 8px; }
hr { border: none; border-top: 1px solid ${border}; margin: 24px 0; }
</style></head><body>${html}</body></html>`;
  }
  if (ext === 'css') {
    return `<!DOCTYPE html>
<html><head><style>${content}</style></head>
<body style="font-family: -apple-system, sans-serif; padding: 24px; background: ${bg}; color: ${text};">
<h2>CSS 预览</h2>
<p>这是一段示例文本，用于展示 CSS 样式效果。</p>
<div class="container">
  <h1>标题示例</h1>
  <p>正文内容示例。这是一个<a href="#">链接</a>。</p>
  <button>按钮示例</button>
</div>
</body></html>`;
  }
  return `<!DOCTYPE html>
<html><head><style>
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; align-items: center; justify-content: center;
  height: 100vh; margin: 0; color: #888; background: ${bg}; }
</style></head><body><p>此文件类型不支持预览</p></body></html>`;
}

function formatTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatMemory(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
}

function CppOutput({ result, loading, theme }: { result: CompileResult | null; loading: boolean; theme: string }) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#1e1e2e' : '#ffffff';
  const text = isDark ? '#cdd6f4' : '#1d1d1f';
  const border = isDark ? '#313244' : '#e0e0e0';
  const muted = isDark ? '#6c7086' : '#8e8e93';

  if (loading) {
    return (
      <div className="cpp-output" style={{ background: bg, color: text }}>
        <div className="cpp-status compiling" style={{ borderBottomColor: border }}>
          <span className="spinner" style={{ borderColor: border, borderTopColor: '#89b4fa' }}></span>
          编译中...
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="cpp-output" style={{ background: bg, color: text }}>
        <div className="cpp-status empty" style={{ borderBottomColor: border }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.5">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          点击运行按钮编译执行
        </div>
      </div>
    );
  }

  return (
    <div className="cpp-output" style={{ background: bg, color: text }}>
      {!result.success && (
        <div className={`cpp-status ${result.stage === 'compile' ? 'error' : 'warning'}`} style={{ borderBottomColor: border }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {result.stage === 'compile' ? (
              <>
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </>
            ) : (
              <>
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </>
            )}
          </svg>
          {result.stage === 'compile' ? '编译失败' : '运行错误'}
          {result.stats?.compileTime && (
            <span className="cpp-stats" style={{ color: muted }}>
              编译耗时 {formatTime(result.stats.compileTime)}
            </span>
          )}
        </div>
      )}
      {result.success && (
        <div className="cpp-status success" style={{ borderBottomColor: border }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          运行成功
          {result.stats && (
            <span className="cpp-stats" style={{ color: muted }}>
              编译 {formatTime(result.stats.compileTime)}
              {result.stats.runTime !== undefined && <> · 运行 {formatTime(result.stats.runTime)}</>}
              {result.stats.peakMemory != null && <> · 内存 {formatMemory(result.stats.peakMemory)}</>}
            </span>
          )}
        </div>
      )}
      <pre className="cpp-result" style={{ background: bg, color: text }}>
        {result.output}
        {result.stdout && result.stdout !== result.output && (
          <>
            {'\n\n--- 程序输出 ---\n'}
            {result.stdout}
          </>
        )}
      </pre>
    </div>
  );
}

export function PreviewPanel() {
  const { activeFile, showPreview, theme } = useAppContext();
  const [cppResult, setCppResult] = useState<CompileResult | null>(null);
  const [cppLoading, setCppLoading] = useState(false);
  const [stdin, setStdin] = useState('');
  const [splitPosition, setSplitPosition] = useState(40);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const ext = activeFile ? getFileExtension(activeFile.name) : '';
  const isCpp = ext === 'cpp' || ext === 'c++' || ext === 'cc' || ext === 'cxx';

  useEffect(() => {
    setCppResult(null);
  }, [activeFile?.id]);

  const handleCompile = async () => {
    if (!activeFile?.content || !isCpp) return;
    
    setCppLoading(true);
    try {
      const result = await compileCpp(activeFile.content, stdin);
      setCppResult(result);
    } catch (err) {
      setCppResult({
        success: false,
        stage: 'compile',
        output: err instanceof Error ? err.message : '编译请求失败'
      });
    } finally {
      setCppLoading(false);
    }
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const relativeY = e.clientY - rect.top;
      const percentage = (relativeY / rect.height) * 100;
      setSplitPosition(Math.max(20, Math.min(80, percentage)));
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

  const previewHtml = useMemo(() => {
    if (!activeFile?.content) return '';
    if (isCpp) return '';
    return buildPreviewHtml(activeFile.content, ext, theme);
  }, [activeFile?.content, activeFile?.name, ext, isCpp, theme]);

  if (!showPreview) return null;

  return (
    <div className="preview-panel">
      <div className="preview-header">
        <span className="preview-title">预览</span>
        {activeFile && <span className="preview-filename">{activeFile.name}</span>}
        {isCpp && (
          <button 
            className="compile-btn" 
            onClick={handleCompile}
            disabled={cppLoading}
            title="编译运行 (Ctrl+Enter)"
          >
            {cppLoading ? (
              <span className="btn-spinner"></span>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
            {cppLoading ? '编译中' : '运行'}
          </button>
        )}
      </div>
      <div className="preview-content" ref={containerRef}>
        {activeFile ? (
          isCpp ? (
            <>
              <div className="cpp-section" style={{ height: `${splitPosition}%` }}>
                <div className="section-header">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="4 17 10 11 4 5" />
                    <line x1="12" y1="19" x2="20" y2="19" />
                  </svg>
                  <span className="section-title">输入</span>
                </div>
                <textarea
                  className="stdin-input"
                  value={stdin}
                  onChange={e => setStdin(e.target.value)}
                  placeholder="在此输入程序需要的数据，每行一个值&#10;例如：&#10;1 2 3 4 5&#10;6 7 8 9 10"
                />
              </div>
              <div 
                className={`split-bar ${isDragging ? 'dragging' : ''}`}
                onMouseDown={handleMouseDown}
              >
                <div className="split-bar-handle">
                  <div className="handle-dot"></div>
                  <div className="handle-dot"></div>
                  <div className="handle-dot"></div>
                </div>
              </div>
              <div className="cpp-section output-section" style={{ height: `${100 - splitPosition}%` }}>
                <div className="section-header">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span className="section-title">输出</span>
                </div>
                <CppOutput result={cppResult} loading={cppLoading} theme={theme} />
              </div>
            </>
          ) : (
            <iframe
              className="preview-iframe"
              srcDoc={previewHtml}
              sandbox="allow-scripts"
              title="代码预览"
            />
          )
        ) : (
          <div className="preview-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <p>打开文件以预览</p>
          </div>
        )}
      </div>
    </div>
  );
}
