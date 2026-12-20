# FOLIA · 黑膠聆聽室 / 繁體中文播放器

執行 `start_player.bat`。啟動器會檢查 Python、啟動同包 Bridge，通過 health check 後開啟播放器。請保留 Bridge 視窗；若 8765 已被舊版 Bridge 使用，先關閉舊視窗再啟動。

`player.html` 是已打包的單檔，`src/` 是可維護來源。音樂庫沿用原有 IndexedDB 名稱；使用原本瀏覽器與網址，可繼續讀取相同資料。

## 首頁聆聽室

- 首頁可搜尋音樂或匯入本機檔案。一次選取音訊與同名 LRC／TXT 可自動配對。支援 UTF-8、有 BOM 的 UTF-16，UTF-8 解碼失敗時依序嘗試 Big5、GB18030。
- 桌機從唱片下方控制播放，手機使用底部播放列。點擊同步歌詞可跳到該句，跳轉套用已設定的歌詞偏移。點封面或「沉浸模式」進入播放頁。
- [歌詞動態實錄](docs/lyric-reel.webm) 使用模擬節拍與逐字時間，影片無聲。[全部樣式總覽](docs/lyric-overview.jpg) 可快速查看排版。以 `node tests/modes-browser.cjs demo` 重錄。
- [15 種沉浸模式實測對照](docs/modes-comparison.html) 可離線查看桌面與手機截圖。使用左右鍵切換模式。重建對照時，在改版前、後的版本分別執行 `node tests/modes-browser.cjs before` 和 `node tests/modes-browser.cjs after`，再執行 `python tools/compare_modes.py`（需要 Playwright、Chrome 和 Pillow）。
- 歌單選擇只切換瀏覽內容。從 Library 切換「清單」、「方格」、「空間」。空間檢視使用下列海報牆操作。
- 暫停、清空或切歌會取消未完成的播放請求。移除暫停中的歌曲後，下一首保持暫停。新匯入的本機歌詞依歌曲 ID 保存，舊資料仍依歌名與歌手讀取。

## 音樂庫海報牆

- Bravais 實際有幾首歌，就只有幾張海報；不循環、不複製、不在拖曳時生成新海報。隨機感由固定 seed 與歌曲 ID 決定，拖回原處不會重新亂跳。
- 海報從中央向四周自然拼接，不限定總欄數、排數或矩形外框。共享邊緣貼合、沒有內部孔洞；外輪廓可以不規則。鏡頭可上下左右拖曳，範圍依實際海報群計算，僅留 28px 邊緣緩衝，避免滑到遠處空白。
- 每張尺寸由 1×1、2×1、1×2、2×2 整數跨度決定。桌面單格 190px、手機 112px，初始 zoom 為 1，不再依歌曲總量自動放大或縮小；既有手動縮放保留。首頁 tile gap 為 0。
- 原歌曲資訊橫條與結構預留 lane 已移除，海報直接接合；最下方 HomePlayerBar 保持 viewport HUD ownership，不隨牆移動。進入集合後可點頂部「← FOLIA」返回，或按 Esc。
- 點一下選取，再點同張開啟集合或播放。方向鍵選取、Enter 確認、Esc 返回；Ctrl/Cmd + F 篩選。手機長按或「•••」開啟操作。
- 「•••」選單開啟後保持顯示，可直接移到下方選項；點擊外側或 Esc 關閉。刪除立即執行，不另開確認框。音樂庫刪除清理已儲存歌單引用，保留磁碟原檔和目前播放佇列；刪除歌單只刪歌單。佇列移除只影響該次項目。
- 海報底部碰到固定播放列時，標題與操作鈕會上移避讓；操作選單依實際高度向上展開，保留 12px 間距，不遮住播放列，也不移動海報。
- 拖曳累積超過 7px 才啟動，之前不移動相機。停住超過 80ms 再放手不慣性滑動。海報群邊緣有輕微阻力，放手回到合理位置；reduced motion 直接限制位置，不做回彈或慣性。佇列／Grid 保留原有配置。
- 封面預設 cover 填滿磁貼；外觀可切換「完整封面」contain + 模糊填底，或 Polaroid。hover 保留細微浮起、逐步顯示標題／操作與 artwork-derived slot plate。
- HomeStageBackdrop 獨立提供滿版色霧、封面 wash、邊霧及紋理。少量歌曲的 ghost fill 為不可互動的淡化材質；空庫只顯示匯入／搜尋入口，不顯示 ghost 或牆後歌詞。

## 播放頁

預設「流光」歌詞樣式與「潛影」背景。共有 15 種歌詞樣式。

點播放頁的「視覺效果」→「月下潮汐」即可一次套用「月箋」與「潮汐」。兩者也能在外觀面板獨立選用。短篇中日文以直排顯示，長句與英文改為橫排，支援調整字距、墨色和排字方向。海面依播放時間及低頻起伏，「減少動態」會固定海景。閒置 3 秒後隱藏播放控制和導覽列，移動游標或點擊畫面即可喚回。播放器面板、模式、背景、參數、預設及下拉選項使用繁體中文，內部 ID 和設定值相容。

音量在播放控制同排最右側。平常只有靠右的喇叭圖示；懸停或鍵盤聚焦才展開，圖示在左、1px 細滑桿在右。收合時不預留滑桿空間，點擊喇叭切換靜音。

下方小字幕層及其設定已移除，包含下一句預覽、翻譯與羅馬拼音。主歌詞、面板內歌詞與上方和聲保留；舊偏好不會重新開啟下方字幕。

左上滑入顯示返回，右下滑入顯示面板入口；手機先顯示短暫提示。`P` 開關面板、Space 播放／暫停、`F` 全螢幕、`M` 靜音，左右鍵前後 5 秒。

## 開發與驗證

```powershell
python tools/build.py
node tests/unit.cjs
node tests/parity-unit.cjs
node tests/motion-unit.cjs
node tests/wall-unit.cjs
node tests/natural-wall-unit.cjs
node tests/interaction-unit.cjs
python tools/build_test.py
node tests/run-browser.cjs
node tests/repair-browser.cjs
node tests/tide-browser.cjs
node tests/db-version-browser.cjs
node tests/music-service.cjs
node tests/music-catalog.cjs
node tests/lyrics-resolver.cjs
node tests/lyrics-browser.cjs
node tests/music-recovery-browser.cjs
node tests/home-playlists-browser.cjs
node tests/ux-browser.cjs
node tests/avatar-browser.cjs
python tests/bridge_test.py
python tests/stage-visual.py
python tools/package.py
```

Bridge 使用 Python 3.9 以上版本與 requests。視覺測試需要 Pillow。瀏覽器測試需要 Playwright 與 Chrome，亦支援 `%TEMP%/folia-qa-tools/node_modules/playwright`。測試使用獨立資料庫及偏好前綴，封面與音訊為產生的 QA 資料。

驗證範圍及限制見 [docs/VALIDATION.md](docs/VALIDATION.md)。發布包為 `Folia_Player_Natural_Wall.zip`。
