# Vibe Wallpaper 0.7.37

| 階段 | 實作與驗證 | 仍需注意 |
|---|---|---|
| 1 | esbuild 打包。三張原創圖使用 WebP，編譯產生 SHA-256 檔名。只快取帶雜湊的 JS 和 WebP，API 與頁面維持 no-store。 | 連接埠改變會限制跨次快取。保留 PNG 原稿，不以 KTX2 取代未測的裝置格式。 |
| 2 | apps/marketplace 管理入口，runtime/preview 負責預載，runtime/renderer 在每個頁面重用一個 Three.js renderer，runtime/cache 的 Worker 解碼圖片。靜止 350 ms 才預熱，支援 compileAsync、取消舊請求、限制三張材質與閒置 30 秒回收。 | 預覽與桌面各有自己的 GPU context。主執行緒仍需提交 WebGL 工作。 |
| 3 | wallpapers/catalog.json 記錄 40 個內建 ID。15 張共用 Mossmere，3 張共用 Three，22 張風景沿用粒子層。SDK v2 是創作者格式，舊版 HTML 走無腳本沙箱。 | Windows crate 保留在 desktop-host，沿用原設定與升級路徑。無需把每張內建圖複製成獨立網站。 |
| 4 | packages 下的 CLI、SDK、型別與 schema，wallpaper-kit 的 Agent 指南和範本。dev 監看後更新圖片。 | CLI 獨立建置。尚未支援線上商城、公開發布及任意 npm 模組。 |
| 5 | engines/mossmere 在打包時驗證上游固定版本，移除隱藏介面每幀更新和重播自動存檔。停播後保留上一個預覽 15 秒。 | 新場景仍需載入世界。保留居民、天氣、日夜、音效與模擬，未剝離整套經濟系統。 |

## 開發驗收

在 implementation-p4_2_5 執行 npm run prepare 後執行 node --test tests/vibe-platform.test.mjs。原生測試先編譯 desktop-host 的 http-fixture 功能，再執行 node --test scripts/test-native-http-boundary.mjs。CLI 編譯指令見 wallpaper-kit。測試不操作真實使用者桌面。

本機隔離 Chromium、1100 × 766、GT 710，依序請求 18 張場景。用播放器完成事件和兩次 requestAnimationFrame 計時。3 張原創首次 583–986 ms，共用引擎後再次請求 18–30 ms。15 張 Mossmere 首次 7024–25057 ms，立即重開 12–84 ms。重開測量包含恢復舊畫布，不代表全新場景首幀。每張一次，與前期不同測試環境不可直接換算加速倍數。正式 WebView2 冷啟動、長時間顯存及全場景畫質回歸仍待驗證。

## 套件邊界

v2 在無同源權限的 sandbox iframe 內執行 main.js，透過 CSP 限制一般網路存取與子框架。只發送暫停、FPS、資訊省電資料，不提供管理 session 或原生 API。這不是惡意程式防護保證，腳本仍可能消耗 CPU/GPU。只接受可信任作品。套件按內容保存，Marketplace 依 id 顯示較高版本，原桌布仍指向原始快照。不要以 CLI 直接寫入未知或不可信的儲存路徑。


## 0.7.37 驗收摘要

- 以 README 提示獨立創作雨夜街角。首次產物只用 Canvas 2D，補充要求後以 Three.js WebGL 實作。已將實際繪製要求寫回提示。移除 PATH 中的 Node 後，使用獨立 Rust CLI 與 Edge 產生 1920 × 1080 預覽、打包與安裝。Chromium headless shell 在此作品曾截圖超時。
- 15 張 Mossmere 有 14 組種子與歷史，只有 whalesong 和 moss-dawn 共用起點。不同歷史仍要獨立初始化，避免混用居民與場景狀態。移除桌布用不到的遊戲選單、指標操作和一次啟動等待。隔離 Chromium 固定隨機種子比對調整前後每張的首幀及後續取樣，15 張均有動態，兩個取樣點的平均每色頻絕對差四捨五入至小數四位均為 0。未驗證長時間畫面一致性。
- GT 710、1100 × 766、單次量測，啟動至首幀回報後兩次動畫回呼。全景、河燈、極光調整前分別 23.388、17.835、22.770 秒，調整後 22.617、18.135、18.034 秒。後者測試程序樹各消耗約 36.64、27.97、28.20 CPU 秒，RSS 加總約 1194、1255、1320 MiB，含共享頁重複計算。另一次全景 GPU 計時查詢為 2.452 秒。系統負載有變化，無法宣稱全面加速。
- 發版驗證產品及核心共 599 項通過、5 項平台限制跳過，12 個版面與負控制通過。Rust 89 項、原生 HTTP 及差異測試 54 項通過。Windows 原地升級後設定一致，使用隔離資料夾驗證雨夜街角掛載、渲染器確認及退出還原。未重測 Windows 重新登入。
