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

// 获取进程峰值内存（Windows PowerShell）
async function getPeakMemory(pid) {
  try {
    const { execSync } = await import('child_process');
    const psCmd = `(Get-Process -Id ${pid} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty PeakWorkingSet64)`;
    const result = execSync(`powershell -Command "${psCmd}"`, { timeout: 2000 }).toString().trim();
    const mem = parseInt(result);
    return isNaN(mem) ? null : mem;
  } catch {
    return null;
  }
}

router.post('/cpp', async (req, res) => {
  const { code, stdin } = req.body;
  
  if (!code) {
    return res.status(400).json({ error: '代码不能为空' });
  }

  const gppPath = getGppPath();
  if (!gppPath) {
    return res.status(500).json({
      success: false,
      stage: 'compile',
      output: 'g++ not configured. Please configure g++ path via the settings icon.'
    });
  }

  const timestamp = Date.now();
  const sourceFile = join(tmpdir(), `code_${timestamp}.cpp`);
  const execFile = join(tmpdir(), `code_${timestamp}.exe`);

  try {
    writeFileSync(sourceFile, code, 'utf-8');

    // 编译，记录编译耗时
    const compileStart = Date.now();
    exec(`"${gppPath}" "${sourceFile}" -o "${execFile}" -std=c++17`, { timeout: 30000 }, async (compileErr, compileStdout, compileStderr) => {
      const compileTime = Date.now() - compileStart;
      
      if (compileErr) {
        res.json({
          success: false,
          stage: 'compile',
          output: compileStderr || compileErr.message,
          stats: { compileTime }
        });
        cleanup();
        return;
      }

      // 运行，支持 stdin，工作目录设为项目根目录
      const runStart = Date.now();
      const child = spawn(execFile, [], { 
        timeout: 10000,
        cwd: PROJECT_ROOT
      });
      let stdout = '';
      let stderr = '';
      const pid = child.pid;

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', async (exitCode) => {
        const runTime = Date.now() - runStart;
        
        // 尝试获取峰值内存
        let peakMemory = null;
        if (pid) {
          peakMemory = await getPeakMemory(pid);
        }

        if (exitCode !== 0 && stderr) {
          res.json({
            success: false,
            stage: 'run',
            output: stderr,
            stdout: stdout,
            stats: { compileTime, runTime, peakMemory }
          });
        } else {
          res.json({
            success: true,
            output: stdout,
            stats: { compileTime, runTime, peakMemory }
          });
        }
        cleanup();
      });

      child.on('error', async (err) => {
        const runTime = Date.now() - runStart;
        res.json({
          success: false,
          stage: 'run',
          output: err.message,
          stats: { compileTime, runTime }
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
