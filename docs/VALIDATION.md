# 驗證紀錄

## 2026-12-13 · Listening Room 1.0

以 Chrome headless、Playwright、Python 3.14 與 Node 24 驗證。測試產生獨立瀏覽器設定檔，未讀寫使用者曲庫。

- `node tests/run-browser.cjs` 的八組契約共 79 項通過，含實際滑鼠、觸控與鍵盤路徑，並擷取 44 張圖。佇列按鈕檢查面板的 queue 分頁，集合選單以實際顯示的全域播放列量測遮擋。
- `node tests/repair-browser.cjs` 透過 file:// 開啟 player.html，驗證請求取消、同名曲歌詞隔離、交易回滾、移除與 URL 回收、LRC 解析、UTF-16 與 Big5。使用合成 WAV 播放並點擊歌詞跳轉。首屏、長歌名、平板與手機畫面見 tests/artifacts/listening-room-*.png。
- `python tests/bridge_test.py` 以本機 HTTP 伺服器搭配模擬上游回應，檢查 206、416、非法長度、逾時、非預期 JSON、連線中斷與後續請求復原。
- `python tests/stage-visual.py` 的 0、3、4、5、6 首海報牆四角取樣均通過。

## 先前版本紀錄

日期：2026-10-19。Windows、Chrome headless、Playwright；桌面 1440×900、手機 390×844。QA 使用獨立資料庫與偏好，音訊及封面為產生的測試資料。

## 最終行為

Bravais 的自由拼接不是無限內容。有 N 首歌就有 N 個海報節點，不生成、循環或複製封面。沒有將整批海報限制在矩形內，也不依內容外框自動 fit 或放大。相機仍依實際海報群限制範圍，避免拖到遠處空白。

`NaturalWallGeometry` 以歌曲 ID 和 seed 決定整數跨度，從相鄰空格向四周生長。每列／每欄保持連續，確保共享邊緣貼合、沒有內部孔洞，但外輪廓可不規則。桌面單格 190px、手機 112px；尺寸只由 1×1、2×1、1×2、2×2 決定。拖曳不改 seed 或排版。

Bravais 相機依真實內容 extents、viewport 與 zoom 計算合法範圍，邊緣緩衝固定為畫面上的 28px。小曲庫僅能在置中位置附近移動；大曲庫可瀏覽被裁出 viewport 的海報。拖到邊緣有輕微 rubber band，放手 spring-back；reduced motion 直接 clamp。保留 7px 累積 threshold、直接跟手、事件時間速度、短慣性及 stale release。初始 zoom 為 1，手動縮放不依歌曲數量改變。相機範圍不反過來裁切或重新排列海報。佇列與 Grid 保留原有配置。

歷史儲存自然排版 snapshot、seed、相機及 zoom。刪除後只重排剩下的實際歌曲並保留存活 slot 物件；手動重新排列不重建海報節點。既有翻牌、選取、鍵盤、選單和直接刪除保留。

世界 DOM 只包含實際海報及 slot plate；HomePlayerBar 仍在 viewport chrome，不隨相機移動。原資訊橫條和下方小字幕維持移除。14 種 renderer 未修改。

海報的標題與播放／更多按鈕避讓實際 HUD 邊界，僅移動該海報的操作內容，不改 slot 或相機。選單根據實際量測高度選擇向上／向下展開，限制在 HUD 上方 12px 的 viewport 安全區；小視窗可捲動選單。只量測正在互動的海報，沒有逐張量測整個曲庫。

## 檢查結果

| 套件 | 通過數 |
| --- | --- |
| unit / parity-unit / motion-unit | 27 / 8 / 7 |
| wall-unit：保留的 block / Grid 幾何 | 11 |
| interaction-unit：相機輸入與原有限牆支援 | 14 |
| natural-wall-unit：唯一海報、無孔洞、穩定排版、負座標、歷史、可見區域與相機限制 | 7 |
| browser regression / motion | 24 / 11 |
| browser home：共用行為與保留的 finite/Grid 路徑 | 13 |
| browser interaction / stage / player UI / deletion | 6 / 6 / 6 / 5 |
| browser composition：實際 Natural Bravais | 8 |

共 74 項 unit checks、79 項 browser contracts。結果見 `tests/motion-results.json`，原生 mouse/touch 流程另列於 `native`。13 項舊 Home contracts 明確使用 finite 路徑；實際新版 Bravais 由自然排版的 unit、8 項 composition、interaction、stage 及原生輸入流程驗證。

新版 composition 覆蓋 0/1/3/4/5/9/14/17/40 首的精確 DOM 數量。巨大 pointer displacement 會受阻力限制，放手回合法 bounds，viewport 始終保留實際海報，不產生重複內容。另驗證不同 zoom／少量歌曲的 28px 緩衝、排版穩定、collection history 還原 seed／位置、HUD rect 固定，以及 5,000 首局部更新。

5,000 首自然排版案例更新 68 張海報、查詢 154 格；純幾何建構約 0.5 秒，這不包含圖片解碼和 DOM 建立。所有來源海報仍持有 DOM，沒有聲稱完全回收來源節點。穩態 GL location 查詢／buffer 上傳仍為 0；這不保證各裝置的 GPU frame time 或 60 FPS。

原生測試包含選單四列移動與點擊、外側／Esc 關閉、6px jitter、十次 1px 累積拖曳、stale release、HUD 隔離、手機長按立即選項，以及桌面／手機音量伸縮、左右順序和靜音命中。

新增 .65／1／1.6 倍縮放下底部海報的按鈕與每列選單命中測試；桌面及手機另用真實滑鼠點擊底部「更多 → 加入播放佇列」，驗證操作未被 HUD 截走。截圖為 `poster-actions-hud-desktop.png`、`poster-actions-hud-mobile.png`。

`tests/artifacts/` 保留桌面／手機驗證截圖；圖片採測試封面，因此不同歌曲的測試圖片可能相同，資料 ID 與實際節點沒有重複。`tests/stage-visual.py` 檢查空庫及少量內容時的滿版舞台材質，結果見 `tests/stage-visual-results.json`。尚未與 Folia 原版影片逐幀比較。
