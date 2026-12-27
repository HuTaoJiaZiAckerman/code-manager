import { useState, useEffect } from 'react';
import { getGppPath, setGppPath } from '../api';
import './GppConfig.css';

interface GppConfigProps {
  onClose: () => void;
}

export function GppConfig({ onClose }: GppConfigProps) {
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [inputPath, setInputPath] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadGppPath();
  }, []);

  async function loadGppPath() {
    try {
      const data = await getGppPath();
      setCurrentPath(data.gppPath);
      setInputPath(data.gppPath || '');
      setStatus('idle');
    } catch {
      setStatus('error');
      setMessage('获取配置失败');
    }
  }

  async function handleSave() {
    let path = inputPath.trim();
    // 去除 Windows "复制为路径" 自动添加的引号
    path = path.replace(/^["']|["']$/g, '');
    if (!path) {
      setStatus('error');
      setMessage('请输入 g++.exe 的完整路径');
      return;
    }
    try {
      await setGppPath(path);
      setCurrentPath(path);
      setStatus('success');
      setMessage('g++ 路径已保存');
    } catch (err: any) {
      setStatus('error');
      setMessage('保存失败: ' + err.message);
    }
  }

  return (
    <div className="gpp-overlay" onClick={onClose}>
      <div className="gpp-modal" onClick={e => e.stopPropagation()}>
        <div className="gpp-header">
          <h3>C++ 编译器配置</h3>
          <button className="gpp-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="gpp-body">
          <p className="gpp-desc">
            粘贴 g++.exe 的完整路径以启用 C++ 编译和语法检查功能。
          </p>

          <div className="gpp-input-group">
            <input
              type="text"
              className="gpp-input"
              value={inputPath}
              onChange={e => { setInputPath(e.target.value); setStatus('idle'); setMessage(''); }}
              placeholder="例如: C:\MinGW\bin\g++.exe"
            />
            <button className="gpp-save-btn" onClick={handleSave}>
              保存
            </button>
          </div>

          <div className="gpp-current">
            <span className="gpp-label">当前路径:</span>
            <span className={`gpp-path ${currentPath ? 'valid' : 'invalid'}`}>
              {currentPath || '未配置'}
            </span>
          </div>

          {message && (
            <div className={`gpp-message ${status}`}>
              {message}
            </div>
          )}

          <div className="gpp-hint">
            <strong>提示:</strong>
            <ul>
              <li>Windows: 通常在 <code>C:\MinGW\bin\g++.exe</code> 或 <code>C:\msys64\mingw64\bin\g++.exe</code></li>
              <li>macOS/Linux: 通常在 <code>/usr/bin/g++</code> 或 <code>/usr/local/bin/g++</code></li>
              <li>可以在文件资源管理器中右键 g++.exe → 属性 → 复制完整路径</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
