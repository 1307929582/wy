# 纸鸢物语 — AI 文字互动游戏平台

基于 Express + SQLite 的 AI 文字互动游戏合集，包含 14 款不同主题的游戏。

## 快速启动

```bash
# 1. 安装依赖
npm install

# 2. 配置 AI（见下方说明）

# 3. 启动服务
npm start
```

启动后访问 http://localhost:3000

## AI 配置

有两种方式使用 AI：

### 方式一：服务端配置（推荐部署用）

编辑项目根目录的 `.env` 文件：

```env
PORT=3000
AI_API_URL=https://api.openai.com/v1/chat/completions
AI_API_KEY=sk-你的密钥
AI_MODEL=gpt-4o
```

支持任何兼容 OpenAI 格式的 API（OpenAI / DeepSeek / 通义千问 / Ollama 等），只需修改 `AI_API_URL` 和 `AI_MODEL`。

常见配置示例：

| 服务商 | AI_API_URL | AI_MODEL |
|--------|-----------|----------|
| OpenAI | `https://api.openai.com/v1/chat/completions` | `gpt-4o` |
| DeepSeek | `https://api.deepseek.com/v1/chat/completions` | `deepseek-chat` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions` | `qwen-max` |
| Ollama 本地 | `http://localhost:11434/v1/chat/completions` | `qwen2.5` |

### 方式二：前端设置（用户自行配置）

打开网页后，点击底部「设置」→「自定义API」，填入 API 端点、密钥和模型名称。配置保存在浏览器 localStorage 中。

> 如果服务端已配置 `.env`，用户无需在前端填写，可直接使用"羽翎"（内置货币）进行游戏。

## 游戏列表

| 文件 | 游戏名 |
|------|--------|
| quiz.html | 答题游戏 |
| wazong.html | 挖宗 |
| xiaomao.html | 小猫 |
| paohui.html | 跑回 |
| kuaichuan.html | 快穿 |
| lihun.html | 离婚 |
| qingfu.html | 情夫 |
| qizi.html | 棋子 |
| hanzong.html | 寒宗 |
| xiaosan.html | 小三 |
| huancheng.html | 换乘恋爱 |
| tongfang.html | 通房 |
| niandai.html | 年代 |
| qianxi.html | 千禧 |

## 项目结构

```
├── server.js          # Express 后端服务
├── .env               # 环境变量（AI配置）
├── package.json
├── index.html          # 首页（用户设置、游戏入口）
├── chat.html           # 聊天页
├── games/              # 14 款游戏前端页面
│   ├── quiz.html
│   ├── ...
│   └── qianxi.html
├── js/                 # 公共前端模块
│   ├── game-common.js  # GameAPI（AI调用）、货币、VIP 等
│   ├── game-streaming.js
│   ├── game-ui.js
│   └── cloud-save.js
├── prompts/            # 后端 AI 提示词模块（每个游戏一个）
│   ├── index.js        # 提示词注册表
│   ├── quiz.js
│   ├── ...
│   └── qianxi.js
└── data.db             # SQLite 数据库（用户、羽翎余额等）
```

## 技术栈

- **后端**: Node.js + Express
- **数据库**: better-sqlite3 (SQLite)
- **AI**: 兼容 OpenAI API 格式的任意大模型
- **前端**: 纯 HTML/JS（无框架）
