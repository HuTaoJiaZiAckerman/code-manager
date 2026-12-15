import { useRef, useCallback } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type { editor as monacoEditor } from 'monaco-editor';
import { useAppContext } from '../context/AppContext';
import { getLanguageFromFilename, getFileExtension } from '../hooks/fileUtils';
import { checkSyntax } from '../api';
import './CodeEditor.css';

type MonacoInstance = Parameters<OnMount>[1];

export function CodeEditor() {
  const { activeFile, updateContent, theme, markClean, activeTabId } = useAppContext();
  const editorRef = useRef<monacoEditor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<MonacoInstance | null>(null);
  const activeTabIdRef = useRef(activeTabId);
  const markCleanRef = useRef(markClean);
  const syntaxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  activeTabIdRef.current = activeTabId;
  markCleanRef.current = markClean;

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    monaco.editor.defineTheme('code-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1e1e2e',
        'editor.lineHighlightBackground': '#252536',
      },
    });

    monaco.editor.defineTheme('code-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.lineHighlightBackground': '#f5f5f5',
      },
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (activeTabIdRef.current) markCleanRef.current(activeTabIdRef.current);
    });
  }, []);

  const handleChange = useCallback((value: string | undefined) => {
    if (activeFile && value !== undefined) {
      updateContent(activeFile.id, value);

      const ext = getFileExtension(activeFile.name);
      if (ext === 'cpp' || ext === 'c++' || ext === 'cc' || ext === 'cxx' || ext === 'c') {
        const monaco = monacoRef.current;
        if (!monaco) return;
        if (syntaxTimerRef.current) clearTimeout(syntaxTimerRef.current);
        syntaxTimerRef.current = setTimeout(async () => {
          try {
            const errors = await checkSyntax(value);
            const model = editorRef.current?.getModel();
            if (model) {
              const markers = errors.map(err => ({
                severity: err.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
                message: err.message,
                startLineNumber: err.line,
                startColumn: err.column,
                endLineNumber: err.line,
                endColumn: err.column + 1,
              }));
              monaco.editor.setModelMarkers(model, 'cpp', markers);
            }
          } catch (err) {
            console.error('Syntax check failed:', err);
          }
        }, 800);
      }
    }
  }, [activeFile]);

  if (!activeFile) {
    return (
      <div className="editor-empty">
        <div className="editor-empty-content">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <p>选择一个文件开始编辑</p>
          <p className="editor-hint">Ctrl+S 保存 &middot; Ctrl+Shift+F 搜索</p>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <Editor
        key={activeFile.id}
        height="100%"
        language={getLanguageFromFilename(activeFile.name)}
        defaultValue={activeFile.content || ''}
        onChange={handleChange}
        onMount={handleMount}
        theme={theme === 'dark' ? 'code-dark' : 'code-light'}
        options={{
          fontSize: 14,
          fontFamily: "Consolas, 'Courier New', monospace",
          minimap: { enabled: true, scale: 1 },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
          formatOnPaste: true,
          padding: { top: 8 },
          renderWhitespace: 'selection',
          bracketPairColorization: { enabled: true },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
        }}
      />
    </div>
  );
}
