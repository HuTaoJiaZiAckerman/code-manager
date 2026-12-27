import { Router } from 'express';
import { writeFileSync, existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = join(__dirname, '..');
const GPP_CONFIG_PATH = join(PROJECT_ROOT, 'gpp-path.json');

router.get('/gpp-path', (req, res) => {
  try {
    if (existsSync(GPP_CONFIG_PATH)) {
      const config = JSON.parse(readFileSync(GPP_CONFIG_PATH, 'utf-8'));
      res.json({ gppPath: config.gppPath || null });
    } else {
      res.json({ gppPath: null });
    }
  } catch (e) {
    res.json({ gppPath: null });
  }
});

router.post('/gpp-path', (req, res) => {
  try {
    let { gppPath } = req.body;
    if (!gppPath) {
      return res.status(400).json({ error: '路径不能为空' });
    }
    // 去除 Windows "复制为路径" 自动添加的引号
    gppPath = gppPath.replace(/^["']|["']$/g, '');
    writeFileSync(GPP_CONFIG_PATH, JSON.stringify({ gppPath }, null, 2), 'utf-8');
    res.json({ success: true, gppPath });
  } catch (e) {
    res.status(500).json({ error: '保存失败: ' + e.message });
  }
});

export default router;
