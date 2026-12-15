import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { getDb, saveDatabase } from '../db.js';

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

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const result = db.exec(`
      SELECT id, name, type, content, parent_id, created_at, updated_at
      FROM files
      WHERE user_id = ?
    `, [req.userId]);

    const files = [];
    if (result.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(row => {
        const file = {};
        columns.forEach((col, i) => { file[col] = row[i]; });
        files.push(file);
      });
    }

    const fileMap = new Map();
    files.forEach(f => fileMap.set(f.id, { ...f, children: [] }));

    const roots = [];
    files.forEach(f => {
      const node = fileMap.get(f.id);
      if (f.parent_id && fileMap.has(f.parent_id)) {
        fileMap.get(f.parent_id).children.push(node);
      } else {
        roots.push(node);
      }
    });

    function sortNodes(nodes) {
      return nodes
        .sort((a, b) => {
          if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
          return a.name.localeCompare(b.name);
        })
        .map(n => ({
          id: n.id,
          name: n.name,
          type: n.type,
          content: n.content,
          children: n.children.length > 0 ? sortNodes(n.children) : undefined
        }));
    }

    res.json(sortNodes(roots));
  } catch (err) {
    console.error('Get files error:', err);
    res.status(500).json({ error: '获取文件失败' });
  }
});

router.post('/', (req, res) => {
  try {
    const { id, name, type, content, parentId } = req.body;

    if (!id || !name || !type) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    const db = getDb();

    if (parentId) {
      const parent = db.exec('SELECT id FROM files WHERE id = ? AND user_id = ?', [parentId, req.userId]);
      if (parent.length === 0 || parent[0].values.length === 0) {
        return res.status(400).json({ error: '父节点不存在' });
      }
    }

    db.run(`
      INSERT INTO files (id, user_id, name, type, content, parent_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [id, req.userId, name, type, content || null, parentId || null]);

    saveDatabase();
    res.json({ success: true });
  } catch (err) {
    console.error('Create file error:', err);
    res.status(500).json({ error: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, content } = req.body;

    const db = getDb();
    const file = db.exec('SELECT id FROM files WHERE id = ? AND user_id = ?', [id, req.userId]);
    if (file.length === 0 || file[0].values.length === 0) {
      return res.status(404).json({ error: '文件不存在' });
    }

    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id, req.userId);
      db.run(`UPDATE files SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`, values);
      saveDatabase();
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Update file error:', err);
    res.status(500).json({ error: '更新失败' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const db = getDb();
    const file = db.exec('SELECT id, type FROM files WHERE id = ? AND user_id = ?', [id, req.userId]);
    if (file.length === 0 || file[0].values.length === 0) {
      return res.status(404).json({ error: '文件不存在' });
    }

    function deleteRecursive(nodeId) {
      const children = db.exec('SELECT id FROM files WHERE parent_id = ? AND user_id = ?', [nodeId, req.userId]);
      if (children.length > 0) {
        children[0].values.forEach(row => deleteRecursive(row[0]));
      }
      db.run('DELETE FROM files WHERE id = ? AND user_id = ?', [nodeId, req.userId]);
    }

    deleteRecursive(id);
    saveDatabase();

    res.json({ success: true });
  } catch (err) {
    console.error('Delete file error:', err);
    res.status(500).json({ error: '删除失败' });
  }
});

router.post('/import', (req, res) => {
  try {
    const { files } = req.body;

    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: '没有文件' });
    }

    const db = getDb();

    files.forEach(f => {
      db.run(`
        INSERT OR REPLACE INTO files (id, user_id, name, type, content, parent_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [f.id, req.userId, f.name, f.type, f.content || null, f.parentId || null]);
    });

    saveDatabase();
    res.json({ success: true });
  } catch (err) {
    console.error('Import files error:', err);
    res.status(500).json({ error: '导入失败' });
  }
});

export default router;
