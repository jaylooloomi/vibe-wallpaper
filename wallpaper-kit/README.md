# Vibe Wallpaper 創作指南

先把 [這份規則](AGENTS.md) 交給 Agent。Windows 上從專案根目錄執行下列 PowerShell。第一次編譯需要 Rust，之後可以直接分發 vibe.exe 和授權文件。截圖需要 Edge 或 Chrome，也可用 VIBE_CHROME 指定 Chromium 執行檔。

```powershell
cargo build --locked --manifest-path packages/wallpaper-cli/Cargo.toml
$vibe = (Resolve-Path packages/wallpaper-cli/target/debug/vibe.exe).Path
& $vibe create rainy-corner --template threejs
& $vibe validate rainy-corner
& $vibe screenshot rainy-corner
& $vibe pack rainy-corner
```

打開桌布庫 → 匯入檔案 → 選 rainy-corner/wallpaper.vibe → 預覽 → 套用。也可直接匯入專案資料夾。CLI 的 install 接受原始專案目錄，需明確傳入 --store 加絕對路徑。安裝後重開桌布庫讀取。dev 監看 HTML 和 main.js，重新輸出 preview.png，按 Ctrl+C 停止。截圖會覆蓋這張圖。

| 模板 | 起點 |
|---|---|
| basic-html | 靜態漸層 |
| css-animation | 漸變天空 |
| canvas-particles | 漂浮光點 |
| threejs | 旋轉立方體 |
| shader | WebGL2 色帶 |

index.html 放標記和內嵌 CSS，或另存 style.css 自動載入，main.js 放經典腳本。圖片位於 assets/，檔名限英文、數字、點、底線及連字號，使用 assets/name.webp 形式，每張引用一次。支援 PNG、JPEG、WebP。三維模板提供 [THREE 子集](../engines/three/sdk.js)，不要引用 CDN。參考 [型別](../packages/wallpaper-sdk/vibe.d.ts) 和 [規格](../packages/wallpaper-schema/wallpaper.schema.json)。用相同 id 並提高 version 更新，已套用的快照要重新選用。CLI 驗證結構與大小，不能判斷美術品質。

原始資料夾匯入上限 100 檔、1.4 MB。建議用 pack 後匯入，序列化結果連封面上限 2 MiB。過大的封面請先壓縮。舊版 [暮色](example) 保持無腳本模式。腳本僅支援 v2，勿執行來路不明的套件。
