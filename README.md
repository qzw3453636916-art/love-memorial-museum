# 恋爱纪念数字博物馆 · Our Story

一个可离线打开、适配手机与电脑的恋爱纪念单页网站。

## 在线访问

https://qzw3453636916-art.github.io/love-memorial-museum/

## 功能

- Hero 打字机逐字情话
- 实时恋爱计时器
- 拍立得照片流 + 3D 翻转手记
- 甜蜜时间轴
- 黑胶唱片播放器
- 时光密码信件 + 全屏爱心粒子

## 技术

纯 HTML / CSS / JavaScript，所有样式与脚本内嵌，无任何外部 CDN 依赖。

## GitHub Pages

本仓库使用 `main` 分支的 `/docs` 目录发布。

## 更新方式

编辑 `docs/index.html` 与 `docs/assets/`，提交并推送到 `main` 分支后，GitHub Pages 会自动重新构建。
## 根目录与 docs 同步

GitHub Pages 发布的是 `docs/` 目录，编辑源在根目录的 `index.html` 与 `assets/`。

- **自动同步**：已配置 `.githooks/pre-commit`，每次 `git commit` 前会自动把根目录同步到 `docs/`。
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

播放器支持多首歌单：

1. 把 mp3 文件放进 `assets/music/`
2. 在 `docs/index.html` 或根目录 `index.html` 中找到 `MUSIC_PLAYLIST`
3. 按下面的格式添加歌曲：

```js
var MUSIC_PLAYLIST = [
  { title: "我们的歌", artist: "Our Story", src: "./assets/music/bgm.mp3" },
  { title: "第二首歌", artist: "歌手名", src: "./assets/music/song2.mp3" },
  { title: "第三首歌", artist: "歌手名", src: "./assets/music/song3.mp3" }
];
```

4. 提交并推送后，GitHub Pages 会自动更新。