import { useState } from 'react';
import { login, register, resetPassword, setAuth } from '../api';
import './LoginPage.css';

interface LoginPageProps {
  onLogin: () => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username.trim()) {
      setError('请填写用户名');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('请填写密码');
        return;
      }
    } else if (mode === 'register') {
      if (!password || !confirmPassword) {
        setError('请填写密码和确认密码');
        return;
      }
      if (password !== confirmPassword) {
        setError('两次密码不一致');
        return;
      }
    } else if (mode === 'reset') {
      if (!newPassword) {
        setError('请填写新密码');
        return;
      }
      if (newPassword.length < 6) {
        setError('密码至少6个字符');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const result = await login(username.trim(), password);
        setAuth(result);
        onLogin();
      } else if (mode === 'register') {
        const result = await register(username.trim(), password);
        setAuth(result);
        onLogin();
      } else if (mode === 'reset') {
        await resetPassword(username.trim(), newPassword);
        setSuccess('密码重置成功，请登录');
        setMode('login');
        setPassword('');
        setNewPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <h1>Code Manager</h1>
          <p>在线代码管理工具</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>用户名</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="请输入用户名"
              disabled={loading}
            />
          </div>

          {mode !== 'reset' && (
            <div className="form-group">
              <label>密码</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="请输入密码"
                disabled={loading}
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="form-group">
              <label>确认密码</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="再次输入密码"
                disabled={loading}
              />
            </div>
          )}

          {mode === 'reset' && (
            <div className="form-group">
              <label>新密码</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="请输入新密码（至少6位）"
                disabled={loading}
              />
            </div>
          )}

          {error && <div className="form-error">{error}</div>}
          {success && <div className="form-success">{success}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? '处理中...' : mode === 'login' ? '登录' : mode === 'register' ? '注册' : '重置密码'}
          </button>

          <div className="login-switch">
            {mode === 'login' && (
              <>
                <span>没有账号？</span>
                <button type="button" onClick={() => { setMode('register'); setError(''); setSuccess(''); }}>
                  去注册
                </button>
                <span className="login-divider">|</span>
                <button type="button" onClick={() => { setMode('reset'); setError(''); setSuccess(''); }}>
                  忘记密码？
                </button>
              </>
            )}
            {mode === 'register' && (
              <>
                <span>已有账号？</span>
                <button type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>
                  去登录
                </button>
              </>
            )}
            {mode === 'reset' && (
              <>
                <span>想起密码了？</span>
                <button type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>
                  去登录
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
