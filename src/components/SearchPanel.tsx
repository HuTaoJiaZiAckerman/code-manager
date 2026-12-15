import { useState, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';
import type { SearchResult } from '../types';
import './SearchPanel.css';

export function SearchPanel() {
  const { searchAll, openFile, showSearch } = useAppContext();
  const [query, setQuery] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(() => {
    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    const r = searchAll(query, useRegex);
    setResults(r);
    setSearched(true);
  }, [query, useRegex, searchAll]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleResultClick = (result: SearchResult) => {
    openFile(result.file.id);
  };

  if (!showSearch) return null;

  return (
    <div className="search-panel">
      <div className="search-header">
        <span className="search-title">搜索</span>
      </div>
      <div className="search-input-area">
        <input
          className="search-input"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="搜索文件内容..."
          autoFocus
        />
        <div className="search-options">
          <button
            className={`search-opt-btn ${useRegex ? 'active' : ''}`}
            onClick={() => setUseRegex(!useRegex)}
            title="正则表达式"
          >
            .*
          </button>
          <button className="search-opt-btn search-run" onClick={handleSearch} title="搜索">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
        </div>
      </div>
      <div className="search-results">
        {searched && results.length === 0 && (
          <div className="search-empty">无结果</div>
        )}
        {searched && results.length > 0 && (
          <div className="search-count">{results.length} 个结果</div>
        )}
        {results.map((r, i) => (
          <div
            key={`${r.file.id}-${r.line}-${i}`}
            className="search-result-item"
            onClick={() => handleResultClick(r)}
          >
            <div className="search-result-file">{r.file.name}</div>
            <div className="search-result-line">
              <span className="search-result-ln">{r.line}:{r.column}</span>
              <span className="search-result-text">{r.text}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
