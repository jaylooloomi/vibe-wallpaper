# Vibe Wallpaper 的 Windows 實體 GPU 測試

此工具測試桌布庫內「拉拉與飛行城」的實際 WebGL 預覽。執行環境是 Windows x64、Edge 穩定版與內建測試環境。請使用本機互動式工作階段，接上電源並保持視窗在前景。使用固定的顯示卡、電源設定與驅動版本。雙 GPU 主機請先在 Windows 圖形設定指定 Edge 使用的 GPU。

## 執行

請先將 ZIP 完整解壓到本機短路徑（例如 C:\VibeGPU），雙擊 run.cmd。需要 Windows 10 或 11 x64、已安裝的 Microsoft Edge 穩定版及啟用的圖形加速。套件內含 Python 3.12.10 嵌入式執行環境與所有相依套件，不需要安裝 Python、Node.js 或使用 pip。執行時不會安裝任何套件，也不會上傳測試結果。

測試會開啟並關閉 16 個隔離的 Edge 工作階段。請保持測試視窗可見並等候完成。結束時會以預設瀏覽器開啟 results-日期時間 內的 report.html。可直接複製這一個 HTML 分享報告，內含 GPU 型號與驅動資訊、測速數據及兩個渲染階段的圖像。若工具目錄無法寫入，結果會存到 %LOCALAPPDATA%\VibeGpuBenchmark。出錯時也會嘗試產生說明頁。移除工具只需刪除解壓目錄及不需要的報告。

## 開發者重建

從完整 Git 儲存庫重建需要 Python 3.11 以上、Node.js 22 以上和 Git，確認包含 build.py 指定的四個提交。在 tools/gpu-bench 執行以下命令。請從 python.org 下載 python-3.12.10-embed-amd64.zip，另存為 deps/python.zip。其餘 Windows wheel 從 PyPI 下載，所有檔案須通過 windows.sha256 檢查。

```powershell
py -3 build.py builds
py -3 -m pip download --dest deps --platform win_amd64 --python-version 312 --only-binary=:all: -r requirements.txt greenlet==3.5.6 typing_extensions==4.16.0 pyee==13.0.1
py -3 package_fixture.py builds Vibe-GPU-Portable.zip deps
```

## 判讀

- main、cold、visibility、binary 依次對應 88d13a3、565880a、13590dd、b079492。每輪反轉順序，每版各三次。每次使用新瀏覽器和空白使用者設定檔，停用圖庫選取預熱。保持真實按鈕、場景產生和渲染完成通知。作業系統檔案與顯示驅動快取可能保留。
- times.json 的 ready 是從點擊至可見畫布與停止預覽狀態完成的毫秒數。paint 再等兩次動畫幀回呼，作為瀏覽器呈現時間的近似值。capture 另含截圖及傳輸時間。這些時間不含啟動 Edge、載入圖庫或啟動 Windows 桌面程式。
- profiles.json 是獨立的診斷輪次，記錄場景建立、其餘設定、主要繪製指令、後製與同步讀回。讀回含 GPU 佇列等待和像素複製，不能視為純 GPU 運算時間。第二幀時間也包含第一次讀回造成的等待。每個版本各做一次診斷。
- summary.json 比較 1440 × 900 的首幀與下一幀 RGB 像素。每版都須對照同一台機器的 main。圖檔供人工複核，尤其是陰影、模糊與幾何細節。兩幀相同不能保證所有動畫區段都相同。
- eligibleForReview 需要 Windows 實體 PCI 顯示卡與 Direct3D 裝置符合，所有測速輪次 paint 低於 3000 毫秒，兩幀都有陰影貼圖且對照像素一致。binary 還要驗證載入預編譯資料。若瀏覽器隱藏裝置 ID、使用軟體渲染或切換裝置，不能自動通過。這是送審條件，仍需確認實機及截圖。
- Linux 的 --smoke 僅供診斷，無法取得合併資格。可用 python bench.py builds results-linux --smoke。測試對象是瀏覽器的預覽引擎，沒有測量 WebView2、原生桌布宿主或整機開機時間。
