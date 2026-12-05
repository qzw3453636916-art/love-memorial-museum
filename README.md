# 恋爱纪念数字博物馆 · Our Story

一个可离线打开、适配手机与电脑的恋爱纪念单页网站。

## 在线访问

- 主站（Cloudflare Pages）：https://our-galaxy-story.pages.dev/
- 备用（GitHub Pages）：https://qzw3453636916-art.github.io/love-memorial-museum/

## 功能

- Hero 打字机逐字情话
- 实时恋爱计时器
- 拍立得照片流 + 3D 翻转手记
- 甜蜜时间轴
- 黑胶唱片播放器 + 多曲歌单（支持暂停断点续播）
- 时光密码信件 + 全屏爱心粒子

## 技术

纯 HTML / CSS / JavaScript，所有样式与脚本内嵌，无任何外部 CDN 依赖。

## 个性化设置

在根目录 `index.html` 中找到 `CONFIG` 对象修改日期与称呼：

```js
const CONFIG = {
  loveStart: "2023-02-14T00:00:00",
  secretDate: "2023-02-14",
  yourName: "你",
  loverName: "TA"
};
```

## GitHub Pages 与目录同步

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

播放器支持多首歌单：

1. 把 mp3 文件放进 `assets/music/`
2. 在根目录 `index.html` 中找到 `MUSIC_PLAYLIST`
3. 按下面的格式添加歌曲：

```js
var MUSIC_PLAYLIST = [
  { title: "我们的歌", artist: "Our Story", src: "./assets/music/bgm.mp3" },
  { title: "发如雪", artist: "周杰伦", src: "./assets/music/001 - 发如雪.mp3" }
];
```

4. 提交并推送后，GitHub Pages 会自动更新。
