/* Presentation labels only: saved mode IDs, presets and option values stay stable. */
(() => {
 const labels={
  'Tide':'潮汐','Letter':'月箋','horizontal':'橫排','ivory':'象牙白','gold':'暖金',
  'Player':'播放器','Player Panel':'播放器面板','Controls':'控制','Playground':'進階設定','Lyrics':'歌詞','Volume':'音量','Library':'音樂庫','Queue':'播放佇列','Search':'搜尋','Import music':'匯入音樂',
  'Visualizer Settings Playground':'視覺效果設定','Font':'字型','Font weight':'字重','Lyric scale':'歌詞大小','Subtitle scale':'字幕大小','Subtitle content':'字幕內容','Subtitle opacity':'字幕透明度','Lyric offset (seconds)':'歌詞時間偏移（秒）',
  'Show text':'顯示歌詞','Show subtitles':'顯示字幕','Subtitle soft background':'字幕柔和底色','Blur upcoming lyrics':'模糊即將播放的歌詞','Show harmony':'顯示和聲','Harmony soft background':'和聲柔和底色',
  'Preset':'預設組合','Default':'預設','Calm':'平靜','Cinematic':'電影感','Dense':'密集','Minimal':'簡約','Custom':'自訂','Performance':'效能','Motion':'動態效果','‹ Appearance':'‹ 返回外觀',
  'Appearance':'外觀','Lyric style':'歌詞樣式','Background':'背景','Background brightness':'背景亮度','Theme':'主題色彩',
  'translation':'翻譯','romanization':'羅馬拼音','both':'翻譯與羅馬拼音','none':'不顯示','auto':'自動','high':'高品質','balanced':'平衡','low':'省資源','system':'依系統設定','reduced':'減少動態','full':'完整動態','serif':'襯線字型','mono':'等寬字型',
  'calm':'平靜','normal':'標準','chaotic':'強烈','Classic':'流光','Cadenza':'心象','Cappella':'群唱','Claddagh':'回環','Diorama':'微境','Fume':'浮名','Lumiere':'繪光','Monet':'莫奈','Partita':'雲階','Pendolo':'時計','Sonnet':'商籟','Still':'靜止','Tempera':'凝彩','Tilt':'傾訴',
  'Common':'柔光','Latent':'潛影','Nomand':'漫遊','Sora':'空境','Custom image':'自訂圖片',
  'Breathing':'呼吸幅度','Word rotation':'詞語旋轉','Fragment spread':'文字散布','Bubble corners':'氣泡圓角','Avatar source':'頭像來源','Ring arc':'環形弧度','Camera depth':'鏡頭深度','Camera tracking':'鏡頭跟隨','Camera zoom':'鏡頭縮放','Text hold ratio':'文字停留比例','Light response':'光線反應','Fog':'霧氣濃度','Portrait width':'立繪寬度','Columns':'欄數','Escapement':'擒縱力度','Wheel radius':'齒輪半徑','Lyric arc angle':'歌詞弧線角度',
  'Camera scale':'鏡頭縮放幅度','Motion scale':'動態幅度','Parallax':'視差幅度','Typography swim':'文字游移','Camera drift':'鏡頭漂移','Chromatic offset':'色差偏移','Ghost image':'殘影強度','Transition motion':'轉場位移','Transition blur':'轉場模糊','Transition glitch':'轉場干擾','Composition panels':'構圖區塊數','Color mode':'配色模式','Divider weight':'分隔線粗細','Tilt angle':'傾斜角度','Character stagger':'字元錯落','Segments':'分段數','Color scheme':'色彩配置','Style scale':'樣式大小',
  'cover':'專輯封面','builtin':'內建頭像','color':'純色','custom':'自訂','smooth':'平滑跟隨','stepped':'逐段跟隨','duo':'雙色','mono':'單色','gradient':'漸層','default':'預設','swap':'交換主色','accentAll':'全部使用強調色','primaryAll':'全部使用主色',
  'primary':'主色','secondary':'副色','accent':'強調色','highlight':'高光','glow':'光暈',
  'Custom photograph':'自訂立繪','Role A avatar':'角色 A 頭像','Role B avatar':'角色 B 頭像','Role A emote image':'角色 A 表情圖片','Role B emote image':'角色 B 表情圖片','Add images':'新增圖片','Character images':'角色圖片','Image sources':'圖片來源','frequency':'出現頻率','x':'水平位置','y':'垂直位置','scale':'大小','opacity':'透明度','back':'後景','front':'前景','Remove':'移除',
  'ambient':'環境動態','ready':'音訊就緒','analysing':'音訊分析中'
 };
 Folia.playerText=value=>labels[value]??value;
 // Translate UI attributes at creation; content such as lyrics and filenames is untouched.
 Folia.playerElement=(tag,attributes={},parent)=>{const attrs={...attributes};for(const key of ['text','aria-label','title'])if(typeof attrs[key]==='string')attrs[key]=Folia.playerText(attrs[key]);return Folia.el(tag,attrs,parent);};
})();
