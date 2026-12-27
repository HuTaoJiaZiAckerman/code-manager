import { Router } from 'express';
import { exec, spawn } from 'child_process';
import { writeFileSync, unlinkSync, existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';
import jwt from 'jsonwebtoken';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'code-manager-secret-key-change-in-production';

// 从配置文件读取 g++ 路径
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = join(__dirname, '..');
const GPP_CONFIG_PATH = join(PROJECT_ROOT, 'gpp-path.json');

function getGppPath() {
  try {
    if (existsSync(GPP_CONFIG_PATH)) {
      const config = JSON.parse(readFileSync(GPP_CONFIG_PATH, 'utf-8'));
      if (config.gppPath && existsSync(config.gppPath)) {
        return config.gppPath;
      }
    }
  } catch (e) {
    // ignore
  }
  return null;
}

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

router.post('/cpp', (req, res) => {
  const { code, stdin } = req.body;
  
  if (!code) {
    return res.status(400).json({ error: '代码不能为空' });
  }

  const gppPath = getGppPath();
  if (!gppPath) {
    return res.status(500).json({
      success: false,
      stage: 'compile',
      output: 'g++ not configured. Please run setup-gpp.ps1 or re-run start.bat to select g++.exe.'
    });
  }

  const timestamp = Date.now();
  const sourceFile = join(tmpdir(), `code_${timestamp}.cpp`);
  const execFile = join(tmpdir(), `code_${timestamp}.exe`);

  try {
    writeFileSync(sourceFile, code, 'utf-8');

    // 编译
    exec(`"${gppPath}" "${sourceFile}" -o "${execFile}" -std=c++17`, { timeout: 30000 }, (compileErr, compileStdout, compileStderr) => {
      if (compileErr) {
        // 编译失败
        res.json({
          success: false,
          stage: 'compile',
          output: compileStderr || compileErr.message
        });
        cleanup();
        return;
      }

      // 运行，支持 stdin，工作目录设为项目根目录
      const child = spawn(execFile, [], { 
        timeout: 10000,
        cwd: PROJECT_ROOT
      });
      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        if (code !== 0 && stderr) {
          res.json({
            success: false,
            stage: 'run',
            output: stderr,
            stdout: stdout
          });
        } else {
          res.json({
            success: true,
            output: stdout
          });
        }
        cleanup();
      });

      child.on('error', (err) => {
        res.json({
          success: false,
          stage: 'run',
          output: err.message
        });
        cleanup();
      });

      // 写入 stdin
      if (stdin) {
        child.stdin.write(stdin);
      }
      child.stdin.end();
    });
  } catch (err) {
    res.status(500).json({ error: '编译服务错误: ' + err.message });
    cleanup();
  }

  function cleanup() {
    try {
      if (existsSync(sourceFile)) unlinkSync(sourceFile);
      if (existsSync(execFile)) unlinkSync(execFile);
    } catch (e) {
      // ignore cleanup errors
    }
  }
});

router.post('/syntax', (req, res) => {
  const { code } = req.body;
  
  if (!code) {
    return res.status(400).json({ errors: [] });
  }

  const gppPath = getGppPath();
  if (!gppPath) {
    return res.json({ errors: [] });
  }

  const timestamp = Date.now();
  const sourceFile = join(tmpdir(), `syntax_${timestamp}.cpp`);

  try {
    writeFileSync(sourceFile, code, 'utf-8');

    exec(`"${gppPath}" -fsyntax-only -x c++ "${sourceFile}"`, { timeout: 5000 }, (err, stdout, stderr) => {
      const errors = [];
      
      if (err && stderr) {
        // 解析 g++ 错误输出
        const lines = stderr.split('\n');
        for (const line of lines) {
          // 格式: file:line:column: error: message
          const match = line.match(/:(\d+):(\d+):\s*(error|warning):\s*(.+)/);
          if (match) {
            errors.push({
              line: parseInt(match[1]),
              column: parseInt(match[2]),
              severity: match[3],
              message: match[4]
            });
          }
        }
      }

      res.json({ errors });
      cleanup();
    });
  } catch (err) {
    res.status(500).json({ errors: [], error: '语法检查失败: ' + err.message });
    cleanup();
  }

  function cleanup() {
    try {
      if (existsSync(sourceFile)) unlinkSync(sourceFile);
    } catch (e) {
      // ignore
    }
  }
});

export default router;
