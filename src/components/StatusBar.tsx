import { useAppContext } from '../context/AppContext';
import { getLanguageFromFilename } from '../hooks/fileUtils';
import './StatusBar.css';

export function StatusBar() {
  const { activeFile, tabs, theme } = useAppContext();

  const lang = activeFile ? getLanguageFromFilename(activeFile.name) : 'Plain Text';
  const langLabels: Record<string, string> = {
    javascript: 'JavaScript', typescript: 'TypeScript',
    html: 'HTML', css: 'CSS', json: 'JSON',
    python: 'Python', markdown: 'Markdown',
    plaintext: 'Plain Text',
  };

  return (
    <div className="statusbar">
      <div className="statusbar-left">
        <span className="statusbar-item">
          {activeFile ? `行 ${activeFile.content?.split('\n').length || 0}` : ''}
        </span>
        {activeFile && (
          <span className="statusbar-item">
            {new Blob([activeFile.content || '']).size} bytes
          </span>
        )}
      </div>
      <div className="statusbar-right">
        <span className="statusbar-item">
          {tabs.length} 个标签
        </span>
        <span className="statusbar-item lang">
          {langLabels[lang] || lang}
        </span>
        <span className="statusbar-item">
          {theme === 'dark' ? 'Dark' : 'Light'}
        </span>
      </div>
    </div>
  );
}
