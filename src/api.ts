const API_BASE = 'http://localhost:3001/api';

export interface User {
  id: number;
  username: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export async function register(username: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || '注册失败');
  }
  return res.json();
}

export async function login(username: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || '登录失败');
  }
  return res.json();
}

export async function resetPassword(username: string, newPassword: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, newPassword }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || '重置密码失败');
  }
  return res.json();
}

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchFiles() {
  const res = await fetch(`${API_BASE}/files`, { headers: getHeaders() });
  if (!res.ok) throw new Error('获取文件失败');
  return res.json();
}

export async function createFile(data: { id: string; name: string; type: 'file' | 'folder'; content?: string; parentId?: string | null }) {
  const res = await fetch(`${API_BASE}/files`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('创建失败');
  return res.json();
}

export async function updateFile(id: string, data: { name?: string; content?: string }) {
  const res = await fetch(`${API_BASE}/files/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('更新失败');
  return res.json();
}

export async function deleteFile(id: string) {
  const res = await fetch(`${API_BASE}/files/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('删除失败');
  return res.json();
}

export async function importFiles(files: Array<{ id: string; name: string; type: 'file' | 'folder'; content?: string; parentId?: string | null }>) {
  const res = await fetch(`${API_BASE}/files/import`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ files }),
  });
  if (!res.ok) throw new Error('导入失败');
  return res.json();
}

export interface CompileResult {
  success: boolean;
  stage?: 'compile' | 'run';
  output: string;
  stdout?: string;
  stats?: {
    compileTime: number;
    runTime?: number;
    peakMemory?: number | null;
  };
}

export async function compileCpp(code: string, stdin?: string): Promise<CompileResult> {
  const res = await fetch(`${API_BASE}/compile/cpp`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ code, stdin }),
  });
  if (!res.ok) throw new Error('编译请求失败');
  return res.json();
}

export interface SyntaxError {
  line: number;
  column: number;
  severity: 'error' | 'warning';
  message: string;
}

export async function checkSyntax(code: string): Promise<SyntaxError[]> {
  const res = await fetch(`${API_BASE}/compile/syntax`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ code }),
  });
  if (!res.ok) throw new Error('语法检查请求失败');
  const data = await res.json();
  return data.errors || [];
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function getToken(): string | null {
  return localStorage.getItem('token');
}

export function getUser(): User | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function setAuth(data: AuthResponse) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}

// 本地文件 API
export interface LocalFileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: string;
}

export async function listLocalDirectory(path: string): Promise<{ path: string; items: LocalFileItem[] }> {
  const res = await fetch(`${API_BASE}/local/list?path=${encodeURIComponent(path)}`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('读取目录失败');
  return res.json();
}

export async function readLocalFile(path: string): Promise<{ path: string; content: string; size: number; modifiedAt: string }> {
  const res = await fetch(`${API_BASE}/local/read?path=${encodeURIComponent(path)}`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('读取文件失败');
  return res.json();
}

export async function saveLocalFile(path: string, content: string): Promise<{ success: boolean; modifiedAt: string }> {
  const res = await fetch(`${API_BASE}/local/save`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, content }),
  });
  if (!res.ok) throw new Error('保存文件失败');
  return res.json();
}

export async function createLocalFile(path: string, name: string): Promise<{ success: boolean; path: string }> {
  const res = await fetch(`${API_BASE}/local/create-file`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, name }),
  });
  if (!res.ok) throw new Error('创建文件失败');
  return res.json();
}

export async function createLocalFolder(path: string, name: string): Promise<{ success: boolean; path: string }> {
  const res = await fetch(`${API_BASE}/local/create-folder`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, name }),
  });
  if (!res.ok) throw new Error('创建文件夹失败');
  return res.json();
}

export async function deleteLocal(path: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/local/delete`, {
    method: 'DELETE',
    headers: getHeaders(),
    body: JSON.stringify({ path }),
  });
  if (!res.ok) throw new Error('删除失败');
  return res.json();
}

export async function renameLocal(path: string, newName: string): Promise<{ success: boolean; newPath: string }> {
  const res = await fetch(`${API_BASE}/local/rename`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, newName }),
  });
  if (!res.ok) throw new Error('重命名失败');
  return res.json();
}

// g++ 配置 API
export async function getGppPath(): Promise<{ gppPath: string | null }> {
  const res = await fetch(`${API_BASE}/config/gpp-path`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('获取 g++ 路径失败');
  return res.json();
}

export async function setGppPath(gppPath: string): Promise<{ success: boolean; gppPath: string }> {
  const res = await fetch(`${API_BASE}/config/gpp-path`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ gppPath }),
  });
  if (!res.ok) throw new Error('保存 g++ 路径失败');
  return res.json();
}
