# Atmos HTML 桌布套件設計草案

本文件規劃 codex/marketplace-only 的下一階段。套件格式 v1 尚未實作。首要驗收是讓沒有 Atmos 原始碼的創作者，用 Agent 製作第五款桌布，另一台已安裝 Atmos 的電腦匯入後就能預覽、套用和重啟還原，全程不用重編宿主。

## 現況與邊界

目前 scripts/prepare.mjs 寫入四款清單，src/gallery.js 用圖片和共用動畫預覽，送出 settings.update。src/state.mjs 和 Rust desired_state.rs 驗證固定場景，native_core_http.rs 以 include_bytes! 嵌入圖片。native_http.rs 提供受信任的管理頁與桌布頁，會注入工作階段資訊。這些頁面不能直接換成第三方 HTML。

## 目錄及責任

以下為建議新增的目錄，沿用現有專案，不搬動凍結原型。

~~~text
desktop-host/src/marketplace/         Rust 匯入、索引、版本、移除與復原
desktop-host/src/wallpaper_runtime/   隔離顯示、資源限制、生命週期
implementation-p4_2_5/src/marketplace/ 選擇器、收藏與套用狀態
wallpapers/builtin/<id>/              內建作品，採用相同的套件格式
wallpaper-kit/                        可獨立下載的規格、範本、驗證器、AGENTS.md
~~~

創作者可在任意目錄開發，分享單一 HTML 或整個作品資料夾。每個作品可獨立建立 Git 儲存庫。安裝後資料放在 App 資料區，與安裝程式和主設定分離。

~~~text
%LOCALAPPDATA%/io.atmos.wallpaper/marketplace/
  staging/<random>/                     暫存匯入
  packages/<sha256>/                    驗證後不可變的內容快照
  catalog.json                          可重建索引，記錄來源、版本、摘要
  preferences.json                      收藏等個人偏好
~~~

桌布選擇沿用現有按螢幕分域的設定交易。新增可選的套件參照，包含本機安裝識別碼與內容摘要，缺少參照則讀取舊設定。不要將路徑、作者自填 ID 或清單順序當成信任依據。安裝更新產生新快照，可在驗證成功後切換並保留上一版。不同來源同名時並存，不能靜默覆蓋。

## 給 Agent 的作品契約

~~~text
rain-window/
  wallpaper.json
  index.html
  preview.webp
  style.css
  main.js
  assets/
~~~

~~~json
{
  "schemaVersion": 1,
  "id": "studio.rain-window",
  "version": "1.0.0",
  "name": "雨窗",
  "author": "Studio",
  "entry": "index.html",
  "preview": "preview.webp"
}
~~~

單檔模式只選一個自包含 HTML，匯入器自動補齊識別碼、檔名標題、版本及預設封面。不讀取同層其他檔案。多檔作品使用資料夾模式，entry 必須存在，preview 可省略。僅接受套件內相對路徑。開發者可使用任意框架，交付靜態輸出，不要求使用者安裝 Node、執行指令或提供金鑰。

可交給 Agent 的範例任務：

> 建立名為雨窗的 Atmos v1 桌布。以 HTML、CSS 和 Canvas 畫雨滴，滿版無捲軸，支援超寬與直式螢幕。所有資源隨作品提供。頁面隱藏時暫停動畫，尊重減少動態偏好。輸出上述清單與入口檔，無需存取 Atmos 程式碼。另產出可單獨匯入的自包含 HTML。

## 匯入到顯示

1. Marketplace 的匯入入口接受單檔或資料夾。Rust 複製到暫存、限制大小和檔數、驗證格式與資源。拒絕越界、符號連結、重解析點及大小寫衝突。驗證完才原子發布，失敗保留原版本。
2. 選擇器從唯讀目錄 API 取資料，僅顯示文字及經解碼的靜態封面。選取後才建立預覽。封面與清單不得執行作者程式。內建、本機、未來社群作品共用卡片。
3. 使用獨立、無 Tauri 權限的受限 WebView 與隔離來源，僅允許該版本套件資源。預設禁外網、宿主 API、其他套件、任意檔案、外部導覽、彈窗與下載。不傳管理 session。先以 Windows 實測確認可限制網路與導覽，再開放第三方腳本。
4. 預覽與桌面共用相同載入器，套用時保留螢幕確認與修訂衝突檢查。由受信任宿主確認載入狀態，作品不可自行提交宿主 ACK。載入逾時、損壞、資源超限時回復上一個可用畫面。保留舊元件設定，套件預設獨占畫面。
5. 啟動時讀索引，遺失時重建。只載入使用中的桌布。移除使用中作品前先切換，仍被其他螢幕或回復紀錄引用的快照不能清除。

## 分批交付與驗收

- [ ] **格式與隔離原型**。用第五款獨立 HTML 驗證相對資源、離線、暫停、隔離失敗與復原。凍結 v1 契約前先驗證 Windows WebView2 限制。
- [ ] **本機匯入與目錄**。單檔、資料夾、重複、更新、同名、移除、匯入中斷、索引重建。新增作品不改 JS 或 Rust 列舉。
- [ ] **正式套用與遷移**。四款內建作品逐一套件化，保留舊 ID 對照。測試多螢幕、重啟、退出還原、舊設定、安裝升級與壞包回退。既有發版檢查保持有效，另補 Marketplace 操作與版面驗收。
- [ ] **分享**。先支援匯出與匯入 ZIP，限制解壓量與路徑。公開目錄另行導入作者驗證、授權、審核、完整性、下架及版本更新。只有作者明確發布才會出現在別人的目錄。
