import { useAppContext } from '../context/AppContext';
import './Tabs.css';

export function Tabs() {
  const { tabs, activeTabId, setActiveTab, closeTab, markClean } = useAppContext();

  const handleSave = async (id: string) => {
    await markClean(id);
  };

  const handleClose = (id: string) => {
    const tab = tabs.find(t => t.id === id);
    if (tab?.isDirty) {
      if (confirm(`文件 "${tab.name}" 有未保存的修改，确定关闭吗？`)) {
        closeTab(id);
      }
    } else {
      closeTab(id);
    }
  };

  if (tabs.length === 0) return null;

  return (
    <div className="tabs">
      <div className="tabs-list">
        {tabs.map(tab => (
          <div
            key={tab.id}
            className={`tab ${tab.id === activeTabId ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-name">{tab.name}</span>
            {tab.isDirty && <span className="tab-dot" />}
            <button
              className="tab-close"
              onClick={e => { e.stopPropagation(); handleClose(tab.id); }}
              title="关闭"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}
      </div>
      {activeTabId && tabs.find(t => t.id === activeTabId)?.isDirty && (
        <button className="tab-save-btn" onClick={() => handleSave(activeTabId)} title="保存 (Ctrl+S)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
        </button>
      )}
    </div>
  );
}
