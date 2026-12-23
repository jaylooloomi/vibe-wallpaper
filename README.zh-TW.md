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
  <img src="docs/badges/zh-TW.svg" alt="繁體中文" height="20">
  <a href="README.zh-CN.md"><img src="docs/badges/zh-CN.svg" alt="简体中文" height="20"></a>
  <a href="README.ja.md"><img src="docs/badges/ja.svg" alt="日本語" height="20"></a>
  <a href="README.ko.md"><img src="docs/badges/ko.svg" alt="한국어" height="20"></a>
</p>

<p align="center"><strong>說出你想住進的世界，讓 Agent 把它放到 Windows 桌面上。</strong></p>

**Vibe Wallpaper 是 Windows 動態桌布工具。** 在桌布庫預覽 HTML 動畫與即時 3D 場景，選好再套用到桌面圖示後方。Rust 與 Tauri 宿主透過 WebView2 在本機渲染。

<p align="center"><a href="https://cdn.jsdelivr.net/gh/jaylooloomi/vibe-wallpaper@main/docs/media/vibe-wallpaper-intro-zh-TW.mp4"><img src="docs/media/vibe-wallpaper-demo-zh-TW.gif" width="720" alt="動態示範：按下播放 3D，拉拉與飛行城開始動起來，接著桌布庫篩選 3D 場景並捲動列表"></a><br><sub>▶ 點圖看有配樂的完整影片</sub></p>

**想做自己的桌布嗎？** 把風景描述交給 AI 程式助理，或直接從[五個範本](wallpaper-kit/templates)開始。用 HTML、CSS、JavaScript 或 Three.js 創作，再以 Rust CLI 打包成 `.vibe`。

![Vibe Wallpaper 即時 3D 預覽〈拉拉與飛行城〉，畫面下方有停止預覽按鈕與桌布縮圖列](docs/screenshots/zh-TW-preview.jpg)

## 先挑一張桌布

1. 在 Windows 安裝 Vibe Wallpaper 並確認有 WebView2。開啟桌布庫，左右拖動縮圖，選取想看的場景。標有「安裝」的作品需先安裝。
2. 按 **播放 3D** 看實際動態，喜歡再按 **套用**。想換回去，從右上角齒輪選 **還原原始桌布**。
3. 點左下角的六點圖示開啟桌布庫。用眼睛圖示隱藏作品，或到「已隱藏」重新顯示。

![Vibe Wallpaper 桌布庫面板展開在左側，列出桌布，並提供搜尋框、分類篩選與匯入按鈕](docs/screenshots/zh-TW-library.jpg)

在桌布庫選 **匯入檔案** 開啟 `.vibe` 或 HTML，也能用 **匯入資料夾** 讀取 SDK 專案。只匯入可信任的作品。

## 讓 Agent 做第一張桌布

在這個專案開啟 Agent，貼上下面的指令。換掉第一行，就能改成你想要的場景。

```text
幫我做一張 1920 × 1080 的雨夜街角桌布。街燈映在積水上，細雨往左下落，左側留給桌面圖示。
先讀 wallpaper-kit/AGENTS.md。用內建 THREE.WebGLRenderer 畫出雨絲和水面倒影，沿用 SDK 暫停和省電事件。只用本機素材。
vibe create rainy-corner --template threejs
建立專案後先實作場景，再依序執行以下檢查與打包指令。不要直接打包範本。
vibe validate rainy-corner
vibe screenshot rainy-corner
vibe pack rainy-corner
檢查 WebGL 繪製次數與錯誤碼、裁切、動畫和省電恢復。修好問題再打包，交付原始檔、預覽圖與 .vibe，等我確認後才套用。
```

## 創作工具

SDK v2 需要 0.7.37 以上版本。CLI 另行取得或用 Rust 編譯。截圖需要 Edge 或 Chrome。使用 App 和 CLI 都不需要 Node.js，開發主程式才需要。

在專案根目錄用 PowerShell 執行。建立後先編輯 `index.html`、`style.css` 或 `main.js`，再執行後續三步。

```powershell
cargo build --locked --manifest-path packages/wallpaper-cli/Cargo.toml
$vibe = (Resolve-Path packages/wallpaper-cli/target/debug/vibe.exe).Path
& $vibe create rainy-corner --template threejs

& $vibe validate rainy-corner
& $vibe screenshot rainy-corner
& $vibe pack rainy-corner
```

[SDK](wallpaper-kit/README.md) · [AGENTS.md](wallpaper-kit/AGENTS.md) · [Agent Skill](.agents/skills/vibe-wallpaper/SKILL.md) · [Templates](wallpaper-kit/templates) · [API](packages/wallpaper-sdk/vibe.d.ts)

## 實測與限制

開發版在選定場景後預載，快速滑過縮圖時會取消。GT 710 上三個已預載場景從點擊到預覽約 45–57 毫秒。另測三個場景，未預載時約 8.3–9.4 秒。這是隔離 Chromium 的單次量測，並非正式版效能保證。

## 授權與開發

- [Mossmere 4.5.0 · Ethan Mollick](https://github.com/emollick/mossmere/tree/2215ef62de5fed48ce6cb1f99674911d54a13d91) · [MIT](frontend/src/mossmere/LICENSE) · [Three.js](frontend/src/mossmere/LICENSE-three) · [Lucide](frontend/src/mossmere/LICENSE-lucide)
- 視覺參考 — [konbini-town-3d](https://github.com/StarSharkk/konbini-town-3d) · [Nightscape](https://github.com/WeebLabs/Nightscape) · [beautiful-water](https://github.com/VictorZakharov/beautiful-water) · [NOTICE](frontend/src/marketplace/NOTICE.txt)
- [Catalog](wallpapers/catalog.json) · [Architecture](docs/vibe-platform.md) · [Development](DEVELOPMENT.md) · [Atmos history & licenses](docs/history/README.md)

## 授權

MIT 授權：可自由使用、修改與商用，只要附上作者與來源連結即可。

詳見 [LICENSE](LICENSE)。作者：jaylooloomi · 倉庫：https://github.com/jaylooloomi/vibe-wallpaper
