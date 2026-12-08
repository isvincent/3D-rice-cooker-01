# 經典電鍋立體拆解與原理互動實驗室

以 Three.js 打造的全螢幕 3D 電鍋教學實驗室。在虛擬實驗室中拆解經典外鍋加水式電鍋的 10 大零件，用 X 光透視內部結構，並以物理模擬觀察「外鍋水燒乾 → 雙金屬片彎曲 → 開關跳起 → 保溫」的完整過程。

**線上展示：** `https://<你的帳號>.github.io/rice-cooker-3d-lab/`（依下方步驟啟用 GitHub Pages 後）

## 功能特色

- 🔧 **立體拆解**：拖曳滑桿或一鍵展開 10 大零件，點擊零件飛鏡特寫並顯示材質說明。
- 🔍 **X 光透視**、3D 浮動標籤、自動旋轉、三種經典配色（大紅／大同綠／不鏽鋼銀）。
- 🔥 **五階段烹煮模擬**：外鍋水量 0.5～2 杯、1x／2x／5x 速度，即時顯示外鍋／內鍋溫度、水量、功率與溫度曲線。
- 🧑‍🔬 **互動角色導覽**：4 位角色可點擊聽取教學，支援繁體中文語音導覽（Web Speech API）。
- 🔊 Tone.js 合成音效（開關、跳脫、蒸氣聲）。
- 📝 **隨堂測驗** 5 題與使用說明、保養與安全守則。

## 專案結構

```text
rice-cooker-3d-lab/
├── css/
│   ├── src/
│   │   ├── custom.css
│   │   └── input.css
│   └── style.css
├── icons/
│   ├── apple-touch-icon.png
│   ├── favicon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon-maskable-512.png
├── js/
│   ├── app.js
│   └── pwa.js
├── .gitignore
├── .nojekyll
├── index.html
├── manifest.webmanifest
├── README.md
└── sw.js
```

| 檔案 | 說明 |
|---|---|
| `index.html` | 首頁（唯一頁面） |
| `css/style.css` | 樣式（含 RWD 響應式規則） |
| `js/app.js` | 主程式（3D 場景、模擬、教學互動） |
| `js/pwa.js` | 註冊 Service Worker |
| `sw.js` | Service Worker：離線快取策略 |
| `manifest.webmanifest` | PWA 設定（名稱、圖示、主題色） |
| `icons/` | favicon、App 圖示（192／512／maskable）與 Apple Touch Icon |
| `.nojekyll` | 讓 GitHub Pages 不經 Jekyll 處理 |
| `.gitignore` | 排除系統與編輯器暫存檔 |

## 優化內容

- **移除 Tailwind Play CDN**（約 400 KB 的執行期 JavaScript 編譯器，官方不建議用於正式環境），改為預先編譯、只含實際用到樣式的 `css/style.css`（約 22 KB），首次繪製更快且不會閃爍。
- HTML、CSS、JavaScript 拆成獨立檔案，便於維護與瀏覽器快取。
- 外部函式庫加上 `defer`、`crossorigin`，並對 CDN 與字型 `preconnect`，不阻塞畫面。
- 手機自動將 WebGL 像素比上限降為 1.5，視窗縮放時同步更新，節省效能與電力。
- 修正 Tone.js 在同一瞬間重複觸發音效時拋出 *Start time must be strictly greater…* 錯誤。
- 移除 `user-scalable=no`，恢復使用者縮放頁面的能力（3D 區域仍由 OrbitControls 處理手勢）。
- 圖示按鈕補上 `aria-label`、可見的鍵盤焦點框；教學內容可選取複製；支援 `prefers-reduced-motion`。
- 加上 SEO／社群分享 meta 與 `<noscript>` 提示。

## 本機預覽

Service Worker 必須在 `http://localhost` 或 `https://` 下才會啟用，直接雙擊 `index.html`（`file://`）雖然可看畫面，但不會有 PWA 功能。

```bash
# 擇一即可
python -m http.server 8000
npx serve .
```

開啟 <http://localhost:8000/> 即可。

## 上傳 GitHub 並啟用 GitHub Pages

```bash
cd rice-cooker-3d-lab
git init
git add .
git commit -m "init: 經典電鍋立體拆解與原理互動實驗室"
git branch -M main
git remote add origin https://github.com/<你的帳號>/rice-cooker-3d-lab.git
git push -u origin main
```

1. 到 GitHub 儲存庫 → **Settings → Pages**。
2. **Source** 選 `Deploy from a branch`，Branch 選 `main`、資料夾 `/ (root)`，按 **Save**。
3. 約 1 分鐘後即可在 `https://<你的帳號>.github.io/rice-cooker-3d-lab/` 瀏覽。

> 所有路徑都是相對路徑（`./`），放在子路徑或自訂網域都能正常運作；`.nojekyll` 讓 GitHub Pages 原樣提供檔案。

## PWA（安裝與離線）

- `manifest.webmanifest`：名稱、主題色、啟動網址與 192／512／maskable 圖示，可「加到主畫面」或從瀏覽器網址列安裝成 App。
- `sw.js`：
  - 頁面採「網路優先」，離線時改用快取的 `index.html`。
  - 站內 CSS／JS／圖示安裝時預先快取，之後採 stale-while-revalidate 背景更新。
  - Three.js、GSAP、Tone.js 與 Google Fonts 由 CDN 載入，第一次連線時存入快取，之後即可離線使用。
- **更新網站後**請把 `sw.js` 開頭的 `VERSION` 加一（例如 `v1.0.1`），使用者下次開啟時就會清掉舊快取並取得新版。

## RWD 響應式設計

- 使用 `100dvh` 與 `env(safe-area-inset-*)`，避免手機網址列與瀏海遮住介面。
- **手機直式（< 640px）**：教學面板改為底部抽屜（最高 62% 螢幕），開啟時自動隱藏儀表列與資訊卡，避免互相重疊；首次開啟預設收合。
- **手機橫式（高度 ≤ 520px）**：面板改到右側並避開工具列，儀表列縮小。
- **觸控裝置**：按鈕、分頁、配色點與滑桿把手放大到易於點擊的尺寸。

## 瀏覽器支援

需支援 WebGL 的現代瀏覽器：Chrome／Edge 100+、Safari 15.4+（iOS／iPadOS）、Firefox 100+。

## 使用技術與授權

| 項目 | 版本 | 載入方式 | 授權 |
|---|---|---|---|
| [Three.js](https://threejs.org/) + OrbitControls | r128 | cdnjs／jsDelivr | MIT |
| [GSAP](https://gsap.com/) | 3.12.2 | cdnjs | GSAP Standard License |
| [Tone.js](https://tonejs.github.io/) | 14.8.49 | cdnjs | MIT |
| [Tailwind CSS](https://tailwindcss.com/) | 3.4 | **預先編譯**為 `css/style.css` | MIT |
| Google Fonts：Noto Sans TC、Inter | — | Google Fonts | OFL |

## 開發備註

樣式原始碼在 `css/src/`：`custom.css` 為自訂樣式，`input.css` 為 Tailwind 編譯入口。若修改了 HTML／JS 中的 Tailwind class 或自訂樣式，請重新編譯：

```bash
npx tailwindcss@3 -i css/src/input.css -o css/style.css --content "./index.html,./js/app.js" --minify
```

---

本專案為教學用途的電鍋原理模擬，溫度、時間與水量均為簡化模型；實際操作請依手邊機型的使用說明書。
