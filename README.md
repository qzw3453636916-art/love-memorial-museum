# 恋爱纪念数字博物馆 · Our Story

一个可离线打开、适配手机与电脑的恋爱纪念单页网站（支持**序章/准备期**与**正式恋爱纪念**无缝切换）。

## 在线访问

- 主站（Cloudflare Pages）：https://our-galaxy-story.pages.dev/
- 备用（GitHub Pages）：https://qzw3453636916-art.github.io/love-memorial-museum/

## 功能

- **银河星尘 + 打字机情话**：微光星空背景与渐进文字循环
- **智能计时器 & 里程碑**：支持“准备中待开启 / 约定倒数 / 相爱正计时”，自动计算百天、周年与生日倒数
- **拍立得胶片流 + 高清灯箱**：支持“留白胶片”预留位、3D 翻转手记、左上角放大灯箱预览
- **未完待续时间轴 & 全端同步愿望清单**：支持序章/待解锁节点，通过 `functions/api/wishes.js` + Cloudflare KV 实现“想和你一起做的事”跨设备同步点亮
- **实时全端互动区（`functions/api/live.js`）**：心动信号发射器、此刻双人心情状态卡、星光悄悄话便签墙（支持点赞/删除）及“开启第 1 天”跨端同步
- **黑胶唱片多曲播放器**：歌单面板、进度条拖拽（含无 Range 托管下的自动缓冲跳转）、播放模式切换（顺序/单曲/随机）与暂停断点续播
- **时光密码信件 & 火漆印章**：支持日期或暗号解锁、本地暗号加密、“开启第 1 天”互动与全屏爱心粒子
- **可视化自定义工作室（`?edit=1`）**：支持手机/电脑直接打开 `https://our-galaxy-story.pages.dev/?edit=1` 上传相册照片（自动压缩存入 Cloudflare KV）、修改主题/文案/歌单/愿望/加密信件，点「☁️ 保存并全端同步」即可跨设备实时生效（同时支持导出 `index.html` 备份）

## 快捷自定义（推荐）

- **手机/电脑在线同步编辑**：直接打开 `https://our-galaxy-story.pages.dev/?edit=1`，填写管理口令后即可从手机相册传照片、改文案、点「☁️ 保存并全端同步」，所有人的页面自动同步更新（无需电脑和 Git）。
- **本地离线编辑备份**：双击根目录 `打开自定义编辑器.bat`（或在线页面点「⬇️ 导出备份」）覆盖本地 `index.html`，再双击 `同步并发布.bat` 同步到 Git 仓库。

## 愿望清单全端同步（Cloudflare KV）

项目内置了 Pages Function [functions/api/wishes.js](functions/api/wishes.js)，在 Cloudflare Pages 项目设置中绑定名为 `MUSEUM_KV` 的 KV Namespace 后，任意手机或电脑点亮愿望都会实时同步，GitHub Pages 备用站点也会同步读取该接口。

## 技术

纯 HTML / CSS / JavaScript，所有样式与脚本内嵌，无任何外部 CDN 依赖；云端愿望同步依赖 Cloudflare Pages Functions + KV（离线时自动退回本地保存）。

## 目录同步与发布

本仓库使用 `main` 分支的 `docs/` 目录发布；**所有修改请直接编辑根目录的 `index.html` 与 `assets/`**（勿只改 `docs/`，否则同步时会被覆盖）。

- **自动同步**：已配置 `.githooks/pre-commit`，每次 `git commit` 前会自动将根目录同步到 `docs/`。
- **手动同步**：
  ```powershell
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/sync-docs.ps1
  ```
- **一键同步并发布**：双击 `同步并发布.bat`。
- **新机器启用钩子**：
  ```powershell
  git config core.hooksPath .githooks
  ```

## 添加歌曲

- **手机端直接传歌**：在 `https://our-galaxy-story.pages.dev/?edit=1` 的「🎵 歌单」标签页可直接打开手机文件夹选歌上传（支持 MP3/M4A/AAC/OGG/WAV，单首 <= 24 MiB，自动支持断点续播与进度条拖拽）。
- **本地仓库加歌**：
  1. 把 mp3 文件放进 `assets/music/`（注意 Cloudflare Pages 免费版单文件上限为 25 MiB）
  2. 在 `index.html` 的 `CONFIG.playlist` 中添加一条
  3. 运行 `同步并发布.bat` 提交并推送。
