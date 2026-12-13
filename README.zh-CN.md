<h1 align="center">Vibe Wallpaper</h1>

<p align="center">
  <img src="docs/badges/windows.svg" alt="Windows" height="20">
  <img src="docs/badges/rust.svg" alt="Rust" height="20">
  <img src="docs/badges/tauri.svg" alt="Tauri 2" height="20">
  <img src="docs/badges/webview2.svg" alt="WebView2" height="20">
  <img src="docs/badges/javascript.svg" alt="JavaScript" height="20">
  <img src="docs/badges/threejs.svg" alt="Three.js" height="20">
  <img src="docs/badges/webgl.svg" alt="WebGL 2" height="20">
</p>

<p align="center">
  <a href="README.md"><img src="docs/badges/en.svg" alt="English" height="20"></a>
  <a href="README.zh-TW.md"><img src="docs/badges/zh-TW.svg" alt="繁體中文" height="20"></a>
  <img src="docs/badges/zh-CN.svg" alt="简体中文" height="20">
  <a href="README.ja.md"><img src="docs/badges/ja.svg" alt="日本語" height="20"></a>
  <a href="README.ko.md"><img src="docs/badges/ko.svg" alt="한국어" height="20"></a>
</p>

<p align="center"><strong>描述你想住进的世界，让 Agent 把它放到 Windows 桌面上。</strong></p>

**Vibe Wallpaper 是一款 Windows 动态壁纸应用。** 在壁纸库预览 HTML 动画和实时 3D 场景，再应用到桌面图标后方。Rust 和 Tauri 宿主通过 WebView2 在本地渲染。

**想制作自己的壁纸？** 向 AI 编程助手描述场景，或从[五个模板](wallpaper-kit/templates)开始。使用 HTML、CSS、JavaScript 或 Three.js 创作，再用 Rust CLI 打包为 `.vibe`。

![拉拉与飞行城 · 实时 3D 预览](docs/screenshots/zh-CN-preview.jpg)

## 先挑一张壁纸

1. 在 Windows 上安装 Vibe Wallpaper，确认已安装 WebView2。打开壁纸库，左右拖动缩略图。标有“安装”的作品需要先安装。
2. 点击 **播放 3D** 查看动态效果，喜欢再点 **应用**。要换回原图，在右上角齿轮菜单中选择 **还原原始壁纸**。
3. 点击左下角的六点图标打开壁纸库。用眼睛图标隐藏作品，或在“已隐藏”中恢复显示。

![壁纸库 · 搜索、分类和导入](docs/screenshots/zh-CN-library.jpg)

在壁纸库选择 **导入文件** 打开 `.vibe` 或 HTML，也可用 **导入文件夹** 加载 SDK 项目。仅导入可信的作品。

## 让 Agent 制作第一张壁纸

在项目中打开 Agent，粘贴以下指令。把第一行换成你想要的场景。

```text
制作一张 1920 × 1080 的雨夜街角壁纸。路灯倒映在积水中，细雨向左下方飘落，左侧留给桌面图标。
先读 wallpaper-kit/AGENTS.md。用内置 THREE.WebGLRenderer 绘制雨丝和倒影，响应 SDK 的暂停和节能事件。只用本地素材。
vibe create rainy-corner --template threejs
创建项目后先实现场景，再依次执行以下检查和打包命令。不要直接打包模板。
vibe validate rainy-corner
vibe screenshot rainy-corner
vibe pack rainy-corner
检查 WebGL 绘制次数和错误码、裁切、动画及节能恢复。修复后打包，交付源文件、预览图和 .vibe，等我确认后再应用。
```

## 创作工具

SDK v2 需要 0.7.37 或更高版本。CLI 需单独获取或用 Rust 编译。截图需要 Edge 或 Chrome。使用应用和 CLI 都不需要 Node.js，开发主程序时才需要。

在项目根目录用 PowerShell 执行。创建后先编辑 `index.html`、`style.css` 或 `main.js`，再运行后三步。

```powershell
cargo build --locked --manifest-path packages/wallpaper-cli/Cargo.toml
$vibe = (Resolve-Path packages/wallpaper-cli/target/debug/vibe.exe).Path
& $vibe create rainy-corner --template threejs

& $vibe validate rainy-corner
& $vibe screenshot rainy-corner
& $vibe pack rainy-corner
```

[SDK](wallpaper-kit/README.md) · [AGENTS.md](wallpaper-kit/AGENTS.md) · [Agent Skill](.agents/skills/vibe-wallpaper/SKILL.md) · [Templates](wallpaper-kit/templates) · [API](packages/wallpaper-sdk/vibe.d.ts)

## 实测与限制

开发版会预加载选中的场景。GT 710 上三个已预加载场景从点击到预览约 45–57 毫秒。另测三个场景，冷启动约 8.3–9.4 秒。数据来自隔离 Chromium 的单次测试，实际表现因设备而异。

## 许可与开发

- [Mossmere 4.5.0 · Ethan Mollick](https://github.com/emollick/mossmere/tree/2215ef62de5fed48ce6cb1f99674911d54a13d91) · [MIT](frontend/src/mossmere/LICENSE) · [Three.js](frontend/src/mossmere/LICENSE-three) · [Lucide](frontend/src/mossmere/LICENSE-lucide)
- 视觉参考 — [konbini-town-3d](https://github.com/StarSharkk/konbini-town-3d) · [Nightscape](https://github.com/WeebLabs/Nightscape) · [beautiful-water](https://github.com/VictorZakharov/beautiful-water) · [NOTICE](frontend/src/marketplace/NOTICE.txt)
- [Catalog](wallpapers/catalog.json) · [Architecture](docs/vibe-platform.md) · [Development](DEVELOPMENT.md) · [Atmos history & licenses](docs/history/README.md)
