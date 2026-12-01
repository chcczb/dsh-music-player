# music-player · 音乐播放器

DeepSeek Harness Web 界面内的双模式音乐播放器插件，TypeScript 编写。

A dual-mode music player plugin for the DeepSeek Harness web GUI, written in TypeScript.

## 功能 Features

- **四种模式**：可拖动**悬浮窗**（`shell.overlay`）、**侧边栏面板**（左侧 🎵 图标 → `main` 面板）、**底部 dock 栏**（`shell.bottom` 全宽，左侧歌名/进度/上下曲/暂停，中右三句歌词横向左中右显示、中间为当前句高亮）、**底部迷你栏**（极窄底栏，三句歌词横向左中右、中间为当前句高亮，点击行播放/暂停），一键互切；切换/离开页面时播放不中断（引擎为插件运行时单例）。
- **基础控制**：播放/暂停、上一曲/下一曲、进度拖动、音量、自动连播、首尾循环。
- **四种播放模式**：顺序播放（播完即停）/ 单曲循环 / 歌单循环 / 歌单随机；控制区与底部栏的模式按钮点击循环切换，选择持久化。
- **歌单管理**：队列内**右键菜单**（删除 / 上移一位 / 下移一位）+ **拖动排序**；删除当前曲自动接播下一首，排序与删除随歌单持久化。
- **三种音源**：
  - 本地音频文件（mp3/m4a/flac/ogg/wav…），自动配对同名 `.lrc`；
  - 直链歌单（每行一条 URL / M3U / JSON 数组）；
  - QQ 音乐歌单（**尽力而为**，见下方说明）。
- **歌词**：LRC 解析，随播放进度**逐句高亮 + 自动滚动**，点击歌词句跳转进度；悬浮窗显示**三行歌词、当前播放行居中高亮**；可为当前曲粘贴 LRC。
- **持久化**：设置（音量/模式/悬浮位置）与可序列化歌单存于 Host `$DSH_HOME/plugin-data/music-player/store.json`，重启不丢。本地文件为会话级（objectURL），刷新后需重新导入。
- **主题/本地化**：全部使用宿主 `--dsw-alias-*` 主题令牌，明暗自适应；中英文词典走 Client locale 服务。

## QQ 音乐说明 QQ Music caveat

QQ 音乐**无官方开放 API**。本插件通过 Host 代理社区文档化的接口（歌单 `fcg_ucc_getcdinfo_byids_cp.fcg`、直链 `musicu.fcg` vkey、歌词 `fcg_query_lyric_new.fcg`）。浏览器直连会被 CORS/Referer 拦截，故由 Host 转发。

- **免费歌曲**可取到播放直链；**VIP/付费歌曲取不到链接**，UI 标灰并自动跳过。
- 非官方接口**随时可能失效**；失效时自动降级为「本地 + 直链」模式，核心功能不受影响。
- 仅供个人学习使用，请尊重版权。

## 结构 Layout

```
├── package.json / cordis.patch.yml   # bundle 清单 + Loader 行
├── index.js                          # 构建产物：Host 半（存储 + QQ 代理路由）
├── client.js                         # 构建产物：Client 半（__ModuleLoader__ 工厂）
├── build.mjs / tsconfig.json         # esbuild + tsc 构建配置
├── icon.svg / locale/{en,zh}.json    # 显示元数据
└── src/
    ├── host/index.ts                 # Host 半源码
    └── client/                       # Client 半源码
        ├── entry.tsx                 # 插槽注册入口
        ├── engine.ts                 # 播放引擎单例（Audio + 队列 + 状态）
        ├── sources.ts                # 本地/直链/QQ 音源适配
        ├── lrc.ts                    # LRC 解析 + 当前句二分查找
        ├── ui.tsx                    # 悬浮窗 / 面板 / 歌词 / 导航图标
        ├── i18n.ts / styles.ts       # 词典 / 主题令牌样式
        ├── react-shim.ts             # 运行时 require('react') 桥接
        └── types.ts
```

## 构建 Build

```bash
npm install
npm run build      # esbuild → client.js + index.js
npm run typecheck  # tsc --noEmit
```

React 不打包：`react-shim` 通过模块加载器工厂的 `require('react')` 在运行时解析宿主 React。

## 安装 Install

在 DSH 会话中让 Agent 安装本目录（`plugin_manager install_bundle`），刷新 Web 页面即可。卸载：`plugin_manager remove_bundle @local/music-player`。

安全说明：Host 路由仅接受**本机回环 + 同源**请求（Host/Origin 校验），存储请求体上限 512 KiB。