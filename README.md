# 恋爱纪念数字博物馆 · Our Story

一个可离线打开、适配手机与电脑的恋爱纪念单页网站（支持**序章/准备期**与**正式恋爱纪念**无缝切换）。

## 在线访问

- 主站（Cloudflare Pages）：https://our-galaxy-story.pages.dev/
- 备用（GitHub Pages）：https://qzw3453636916-art.github.io/love-memorial-museum/

## 功能

- **银河星尘 + 打字机情话**：微光星空背景与渐进文字循环
- **智能计时器 & 里程碑**：支持“准备中待开启 / 约定倒数 / 相爱正计时”，自动计算百天、周年与生日倒数
- **拍立得胶片流 + 高清灯箱**：支持“留白胶片”预留位、3D 翻转手记、左上角放大灯箱预览
- **未完待续时间轴 & 愿望清单**：支持序章/待解锁节点，可点击点亮“想和你一起做的事”
- **黑胶唱片多曲播放器**：歌单面板、进度条拖拽、播放模式切换（顺序/单曲/随机）与暂停断点续播
- **时光密码信件 & 火漆印章**：支持日期或暗号解锁、内置 `?encrypt=1` 本地加密助手、“开启第 1 天”互动与全屏爱心粒子

## 技术

纯 HTML / CSS / JavaScript，所有样式与脚本内嵌，无任何外部 CDN 依赖。

## 个性化设置

在根目录 `index.html` 顶部 `<script>` 的 `CONFIG` 对象中集中配置全部内容（文字、计时、歌单、照片、时间轴、愿望清单、信件）：

```js
relationship: {
  loveStart: "",        // 准备期留空 ""；正式在一起后填入如 "2026-12-20T20:00:00"
  loverBirthday: "",    // 选填：如 "05-20"
  confessionEnabled: true
}
```

- **隐藏信件原文（防源码剧透）**：在浏览器中打开 `网址/?encrypt=1`，可用页面底部的“隐私暗号加密助手”在本地生成 `secretHash` 与 `encryptedCipher`，粘贴回 `CONFIG.letter` 即可。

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

1. 把 mp3 文件放进 `assets/music/`（注意 Cloudflare Pages 免费版单文件上限为 25 MiB）
2. 在根目录 `index.html` 的 `CONFIG.playlist` 中添加一条：`{ title: "歌名", artist: "歌手", story: "副标题", src: "./assets/music/文件名.mp3" }`
3. 运行 `同步并发布.bat` 提交并推送，约 1~2 分钟自动更新。
