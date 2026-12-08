# 無人機工作派遣與休假管制系統（iPhone 15 Pro 主畫面 App & GitHub Pages 版）

專為 **iPhone 15 Pro（iOS 主畫面全螢幕 Web App）** 與電腦雙端設計的無人機工作派遣、休假管制與月底交通補助結算系統。純靜態網頁架構，可直接放上 **GitHub Pages** 免費空間供手機連線並加到主畫面測試。

---

## 📦 一、如何放上 GitHub Pages 網頁空間（免寫指令，網頁拖拉即可）

1. 登入您的 [GitHub](https://github.com/) 帳號，點擊右上角 **`+`** ➔ **`New repository`**：
   - **Repository name**：輸入例如 `drone-dispatch`
   - 權限選擇 **`Public`**（免費版 GitHub Pages 需設為 Public；本系統資料只存在嫂子手機本機內，不會上傳至公開網頁伺服器，請安心）
   - 點擊 **`Create repository`**。
2. 在新建好的儲存庫頁面中，點擊 **`uploading an existing file`**（或 `Add file` ➔ `Upload files`）。
3. 打開電腦的 `e:\work3` 資料夾，將以下檔案與資料夾**全選並直接拖拉**進 GitHub 上傳框：
   - `index.html`
   - `manifest.json`
   - `sw.js`
   - `.nojekyll`
   - `README.md`
   - `css`（整個資料夾）
   - `js`（整個資料夾）
   - `icons`（整個資料夾）
4. 點擊下方的綠色按鈕 **`Commit changes`** 完成上傳。
5. 開啟 GitHub Pages 網址：
   - 點擊儲存庫上方的 **`Settings`** ➔ 左側選單點 **`Pages`**。
   - 在 **Build and deployment** 下的 **Branch**，將 `None` 改為 **`main`**（資料夾保持 `/ (root)`），點擊 **`Save`**。
   - 等待約 **1～2 分鐘** 重新整理該頁面，上方就會出現您的專屬網址：
     `https://<您的帳號>.github.io/drone-dispatch/`

---

## 📱 二、老婆 iPhone 15 Pro「加到主畫面」步驟

1. 將上方產生的 `https://<您的帳號>.github.io/...` 網址傳給老婆，請她**使用 iPhone 內建的 Safari 瀏覽器打開**（不要在 LINE 內建瀏覽器裡直接停留，請點右下角「用預設瀏覽器 Safari 開啟」）。
2. 點擊 Safari 畫面底部的 **「分享」圖示（方框向上箭頭 ⬆️）**。
3. 選單往下滑，點選 **「加入主畫面 ➕」**，再點右上角 **「新增」**。
4. iPhone 桌面上就會出現專屬的 **「派遣管制」無人機 App 圖示**！
   - **重要小提醒**：iOS 系統中「Safari 網頁」與「主畫面 App」的本機儲存空間是分開的，請她**從主畫面點擊圖示打開後**再開始正式輸入測試資料（若已在 Safari 輸入過，也可點頂部「💾 備份」再進主畫面 App 點「📂 匯入」即可）。

---

## ✨ 三、針對 iPhone 15 Pro 特別優化的功能

- **完美支援動態島（Dynamic Island）與底部橫條安全區**：從主畫面打開後為全螢幕原生 App 質感，底部配有毛玻璃快速導覽列（`登錄/明細`、`表1交通`、`表2簡曆`、`表3詳曆`、`設定/名冊`）。
- **輸入框絕不自動亂放大**：所有欄位皆針對 iOS Safari 最佳化並搭配數字鍵盤（`inputmode="decimal"`），單手點選常用時段與常用路線超順手。
- **手機一頁全覽報表 vs 原尺寸滑動**：表1、表2、表3 預設自動縮放適應 iPhone 15 Pro 螢幕寬度，一眼看完整個月曆；也可隨時切換「🔍 原尺寸滑動」放大檢視。
- **一鍵分享高畫質報表圖片至 LINE / 存入 iPhone 相簿**：在表1、表2、表3 點擊 **「📤 分享圖片 / 存相簿」**，會直接喚醒 iPhone 原生分享選單，可一鍵傳到 LINE 群組或點「儲存影像」存進手機相簿！
- **自動更新與離線可用**：日後若修改功能並重新上傳至 GitHub，老婆在有網路時打開主畫面 App 就會自動更新至最新版，不必刪除重裝；在無訊號飛場也能離線開啟使用。
