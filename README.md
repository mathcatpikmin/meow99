# 🐾 九九賽車場

二年級九九乘法多人連線遊戲。純靜態網頁（GitHub Pages）＋ Firebase 即時資料庫。

## 上線設定（只需做一次）
1. 到 https://console.firebase.google.com 建立專案（免費 Spark 方案即可）。
2. **Authentication → Sign-in method**：開啟「電子郵件/密碼」和「匿名」。
3. **Realtime Database → 建立資料庫**，地區選 `asia-southeast1`（新加坡），離台灣近。
4. 資料庫的 **規則** 分頁：貼上 `database.rules.json` 全部內容後發布。
5. **專案設定 → 您的應用程式 → 網頁 `</>`**：把 `firebaseConfig` 貼到 `js/config.js`。
6. GitHub 儲存庫 **Settings → Pages**：來源選 `main` 分支。
7. 開啟網站，按「老師登入 → 建立帳號」，先註冊「貓咪老師」。

## 上課流程
老師登入 → 設定座號、乘法、難度 → 開遊戲室 → 各組平板掃 QR code → 選組別、角色、核對座號 → 老師選遊戲。

- QR code 內含房間密碼，只給班上看。
- 大螢幕分頁請保持開著：電腦隊和結束判定由它執行。
- 忘記老師密碼無法用信件找回（帳號不是真的信箱）。

`js/config.js` 保持 `null` 時是單機測試模式。
