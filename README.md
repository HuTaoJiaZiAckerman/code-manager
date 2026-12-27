# Code Manager

一个基于 Web 的代码管理工具，支持在线编辑、编译运行 C++ 代码。

## 功能特性

- 📝 **代码编辑** - 基于 Monaco Editor（VS Code 同款编辑器）
- 🗂️ **文件管理** - 文件树、多标签页、新建/重命名/删除
- 🔍 **全局搜索** - 跨文件搜索，支持正则表达式
- ▶️ **C++ 编译运行** - 本地 g++ 编译，支持 stdin 输入
- 🎨 **主题切换** - Dark/Light 双主题
- 📊 **Markdown 预览** - 实时渲染 Markdown 文件
- 💾 **用户系统** - 注册/登录，数据隔离
- 🔒 **语法检查** - C++ 代码实时语法检查

## 技术栈

**前端：**
- React 19 + TypeScript
- Vite 8
- Monaco Editor
- marked (Markdown 渲染)

**后端：**
- Node.js + Express
- SQLite (sql.js)
- JWT 认证
- bcryptjs 密码加密

## 本地部署

### 环境要求

- Node.js 18+
- g++ (MinGW 或 GCC) - 用于 C++ 编译

### 安装步骤

1. **克隆仓库**
```bash
git clone <your-repo-url>
cd code-manager
```

2. **安装前端依赖**
```bash
npm install
```

3. **安装后端依赖**
```bash
cd server
npm install
cd ..
```

4. **配置 g++ 路径**

   首次运行 `start.bat` 时会自动弹出文件选择对话框，选择 `g++.exe` 即可。
   
   路径会保存到 `server/gpp-path.json`（已加入 .gitignore，不会提交到仓库）。
   
   如需重新配置，删除 `server/gpp-path.json` 后重新运行 `start.bat`。

5. **启动服务**

**方式一：使用启动脚本（推荐）**

Windows:
```bash
# 双击运行
start.bat
# 或
start.ps1
```

**方式二：手动启动**

打开两个终端窗口：

终端 1 - 后端：
```bash
cd server
node index.js
```

终端 2 - 前端：
```bash
npx vite --port 5174
```

6. **访问应用**

打开浏览器访问：http://localhost:5174

## 使用说明

### 注册/登录
- 首次使用需要注册账号
- 用户名至少 3 个字符
- 密码至少 6 个字符

### 文件操作
- **新建文件**：点击文件树顶部的 ➕ 图标
- **新建文件夹**：点击 📁 图标
- **导入文件**：点击 ⬆️ 图标
- **重命名**：悬停文件后点击 ✏️
- **删除**：悬停文件后点击 🗑️

### 编辑代码
- 点击文件打开编辑
- 编辑后标签页会显示圆点标记（未保存）
- 按 `Ctrl+S` 保存

### C++ 编译运行
1. 打开 `.cpp` 文件
2. 右侧自动显示预览面板
3. 在"输入"框中填写 stdin 数据（可选）
4. 点击"运行"按钮
5. 查看"输出"结果

### Markdown 预览
- 打开 `.md` 文件自动显示预览
- 支持实时渲染

### 搜索
- 按 `Ctrl+Shift+F` 打开搜索面板
- 支持正则表达式搜索

## 项目结构

```
code-manager/
├── src/                    # 前端源码
│   ├── components/         # React 组件
│   ├── context/            # 全局状态管理
│   ├── hooks/              # 工具函数
│   ├── api.ts              # API 调用
│   ├── App.tsx             # 主应用
│   └── main.tsx            # 入口文件
├── server/                 # 后端源码
│   ├── routes/             # API 路由
│   ├── db.js               # 数据库
│   └── index.js            # 服务器入口
├── public/                 # 静态资源
├── start.bat               # Windows 启动脚本
├── start.ps1               # PowerShell 启动脚本
└── package.json            # 项目配置
```

## 注意事项

- 数据存储在本地的 SQLite 数据库中（`server/code-manager.db`）
- 建议定期备份数据库文件
- C++ 编译功能需要本地安装 g++
- 本工具仅供本地使用，不适合公网部署

## License

自定义许可证 - 禁止 Anthropic (Claude) 公司及其员工使用。详见 [LICENSE](LICENSE) 文件。
