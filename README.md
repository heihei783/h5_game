# 舞狮逃年 · 春节 H5 跑酷小游戏

大年初一，舞狮踩桩狂奔，别让年兽咬到你的狮尾！横版无尽跑酷，单指操作，纯静态零依赖，可直接部署至 Cloudflare Pages。

## 当前状态

**已完成 v1.0 全部核心玩法、国潮矢量美术、WebAudio 锣鼓音效与贺岁战报海报导出。**

## 运行与部署

### 1. Cloudflare Pages 静态托管（推荐）

本项目为纯静态站点，无需构建步骤：
- **Build command**：留空（无需构建）
- **Build output directory**：`/`（仓库根目录）

直接推送仓库或上传根目录文件即可上线。

### 2. 本地运行

> 因为使用了原生 ES Modules（`<script type="module">`），现代浏览器会拦截 `file://` 协议的模块加载，本地预览请使用任意静态服务器：

```bash
# 任选一种方式
npx serve .
# 或
python -m http.server 8080
```

然后浏览器打开 `http://localhost:8080` 即可游玩。

### 3. 关卡模板校验

```bash
node tools/validate-chunks.js
```

## 操作说明

- **跳跃**：轻点屏幕 / 鼠标左键 / `Space` / `↑` / `W`（按住跳更高，空中再点二段跳）
- **滑铲 / 空中速降**：向下滑动 / 鼠标右键 / `↓` / `S`
- **暂停 / 静音**：右上角按钮或快捷键 `Esc` / `P`（暂停）、`M`（静音）

## 目录结构

```text
h5_game/
├─ index.html                # 单页入口（含内联 SVG 图标，零外链）
├─ css/style.css             # 1280×720 等比自适应覆层与国潮 UI 样式
├─ js/
│  ├─ config.js              # 数值常量、速度曲线、称号与场景映射
│  ├─ storage.js             # localStorage 安全封装 + 内存降级
│  ├─ input.js               # 触摸/鼠标/键盘统一输入队列
│  ├─ audio.js               # WebAudio 程序化合成春节锣鼓 BGM 与 SFX
│  ├─ player.js              # 舞狮物理、可变跳高、土狼时间、预输入缓冲、速降滑铲
│  ├─ beast.js               # 年兽追逐、炸退、扑击表现
│  ├─ level.js               # 32 个 Chunk 模板与动态关卡导演
│  ├─ fx.js                  # 200 上限粒子对象池、烟花、飘字、震屏
│  ├─ render/scene.js        # 4 场景国潮视差背景、坑洞地面与转场
│  ├─ render/actors.js       # 舞狮、年兽、8 种障碍物与 3 种拾取物程序绘制
│  ├─ ui.js                  # 标题/HUD/暂停/复活/战报/竖屏提示控制
│  ├─ share.js               # 1080×1440 贺岁战报 PNG 生成与文案复制
│  └─ main.js                # Game 状态机与固定时间步主循环
├─ tools/validate-chunks.js  # Node 关卡模板规则与可达性校验脚本
└─ docs/H5_GAME_DEV_SPEC.md  # 原始需求与规格手册
```
