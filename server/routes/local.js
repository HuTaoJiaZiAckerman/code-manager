import { Router } from 'express';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, unlinkSync, mkdirSync } from 'fs';
import { join, extname, basename } from 'path';
import jwt from 'jsonwebtoken';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'code-manager-secret-key-change-in-production';

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: '未授权' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'token 无效' });
  }
}

router.use(authMiddleware);

// 获取目录内容
router.get('/local/list', (req, res) => {
  try {
    const { path } = req.query;
    
    if (!path || typeof path !== 'string') {
      return res.status(400).json({ error: '路径不能为空' });
    }

    // 安全检查：确保路径是绝对路径
    if (!path.match(/^[a-zA-Z]:\\/)) {
      return res.status(400).json({ error: '必须是绝对路径' });
    }

    if (!existsSync(path)) {
      return res.status(404).json({ error: '路径不存在' });
    }

    const items = readdirSync(path).map(name => {
      const fullPath = join(path, name);
      const stat = statSync(fullPath);
      return {
        name,
        path: fullPath,
        isDirectory: stat.isDirectory(),
        size: stat.size,
        modifiedAt: stat.mtime
      };
    });

    // 文件夹排在前面，然后按名称排序
    items.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    res.json({ path, items });
  } catch (err) {
    console.error('List directory error:', err);
    res.status(500).json({ error: '读取目录失败: ' + err.message });
  }
});

// 读取文件内容
router.get('/local/read', (req, res) => {
  try {
    const { path } = req.query;
    
    if (!path || typeof path !== 'string') {
      return res.status(400).json({ error: '路径不能为空' });
    }

    if (!existsSync(path)) {
      return res.status(404).json({ error: '文件不存在' });
    }

    const stat = statSync(path);
    if (stat.isDirectory()) {
      return res.status(400).json({ error: '不能读取目录' });
    }

    // 检查文件大小（限制 1MB）
    if (stat.size > 1024 * 1024) {
      return res.status(400).json({ error: '文件太大（最大 1MB）' });
    }

    const content = readFileSync(path, 'utf-8');
    res.json({ path, content, size: stat.size, modifiedAt: stat.mtime });
  } catch (err) {
    console.error('Read file error:', err);
    res.status(500).json({ error: '读取文件失败: ' + err.message });
  }
});

// 保存文件
router.post('/local/save', (req, res) => {
  try {
    const { path, content } = req.body;
    
    if (!path || typeof path !== 'string') {
      return res.status(400).json({ error: '路径不能为空' });
    }

    if (!existsSync(path)) {
      return res.status(404).json({ error: '文件不存在' });
    }

    writeFileSync(path, content, 'utf-8');
    const stat = statSync(path);
    res.json({ success: true, modifiedAt: stat.mtime });
  } catch (err) {
    console.error('Save file error:', err);
    res.status(500).json({ error: '保存文件失败: ' + err.message });
  }
});

// 新建文件
router.post('/local/create-file', (req, res) => {
  try {
    const { path, name } = req.body;
    
    if (!path || !name) {
      return res.status(400).json({ error: '路径和文件名不能为空' });
    }

    const fullPath = join(path, name);
    
    if (existsSync(fullPath)) {
      return res.status(400).json({ error: '文件已存在' });
    }

    writeFileSync(fullPath, '', 'utf-8');
    res.json({ success: true, path: fullPath });
  } catch (err) {
    console.error('Create file error:', err);
    res.status(500).json({ error: '创建文件失败: ' + err.message });
  }
});

// 新建文件夹
router.post('/local/create-folder', (req, res) => {
  try {
    const { path, name } = req.body;
    
    if (!path || !name) {
      return res.status(400).json({ error: '路径和文件夹名不能为空' });
    }

    const fullPath = join(path, name);
    
    if (existsSync(fullPath)) {
      return res.status(400).json({ error: '文件夹已存在' });
    }

    mkdirSync(fullPath);
    res.json({ success: true, path: fullPath });
  } catch (err) {
    console.error('Create folder error:', err);
    res.status(500).json({ error: '创建文件夹失败: ' + err.message });
  }
});

// 删除文件/文件夹
router.delete('/local/delete', (req, res) => {
  try {
    const { path } = req.body;
    
    if (!path) {
      return res.status(400).json({ error: '路径不能为空' });
    }

    if (!existsSync(path)) {
      return res.status(404).json({ error: '路径不存在' });
    }

    const stat = statSync(path);
    
    if (stat.isDirectory()) {
      // 递归删除文件夹（简单实现）
      const items = readdirSync(path);
      for (const item of items) {
        const fullPath = join(path, item);
        const itemStat = statSync(fullPath);
        if (itemStat.isDirectory()) {
          // 递归调用
          const deleteResult = deleteRecursive(fullPath);
          if (!deleteResult) {
            return res.status(500).json({ error: '删除文件夹失败' });
          }
        } else {
          unlinkSync(fullPath);
        }
      }
      // 删除空文件夹
      const { execSync } = require('child_process');
      execSync(`rmdir "${path}"`);
    } else {
      unlinkSync(path);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: '删除失败: ' + err.message });
  }
});

function deleteRecursive(dirPath) {
  try {
    const items = readdirSync(dirPath);
    for (const item of items) {
      const fullPath = join(dirPath, item);
      const stat = statSync(fullPath);
      if (stat.isDirectory()) {
        deleteRecursive(fullPath);
      } else {
        unlinkSync(fullPath);
      }
    }
    const { execSync } = require('child_process');
    execSync(`rmdir "${dirPath}"`);
    return true;
  } catch {
    return false;
  }
}

// 重命名
router.post('/local/rename', (req, res) => {
  try {
    const { path, newName } = req.body;
    
    if (!path || !newName) {
      return res.status(400).json({ error: '路径和新名称不能为空' });
    }

    if (!existsSync(path)) {
      return res.status(404).json({ error: '路径不存在' });
    }

    const dir = join(path, '..');
    const newPath = join(dir, newName);
    
    if (existsSync(newPath)) {
      return res.status(400).json({ error: '目标已存在' });
    }

    const { execSync } = require('child_process');
    execSync(`ren "${path}" "${newName}"`);
    
    res.json({ success: true, newPath });
  } catch (err) {
    console.error('Rename error:', err);
    res.status(500).json({ error: '重命名失败: ' + err.message });
  }
});

export default router;
