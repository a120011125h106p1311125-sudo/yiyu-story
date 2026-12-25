# 奕語物語 — 完整交接文件

- 版本：**v65.0**（威望商店・副本難度・世界王・寵物・收集冊）
- 交接日期：2026-12-22
- 線上網址：`https://4mnaz3f34d8x0.doubao.link/app/app_17kde2gyy9d`
- App ID：`app_17kde2gyy9d`（專案名 `ro-threejs-prototype`）
- 原始碼根目錄：`/home/user/Doubao/chats/38458721679714306/v432work`
- 原始碼壓縮包：`奕語物語_v65.0_完整原始碼.zip`（813 檔、24.7 MB、解壓 26 MB）
- 檔案清單（含每檔行數／位元組／SHA256 前 12 碼）：`manifest.txt`

---

## 0. 接手鐵則（先讀這段，違反會立刻把遊戲弄壞）

1. **這是純前端專案**：沒有後端、沒有資料庫、沒有 npm 建置流程。只有一個「terser 壓縮」步驟。世界狀態靠 `localStorage`，帳號就是瀏覽器。
2. **`index.html` 只載 7 支 JS**。`js/` 底下 30 支模組裡有 23 支**沒有被 index 直接載入**，它們已經被打包進 `bundle.min.js` → 再併進 `worldplus.min.js`。**直接改那些 .js 檔不會生效**，必須重新打包（指令見 §3.3）。
3. **`app.js` 是 26,186 行 / 1.1 MB 的單體檔**，幾乎所有核心系統都在裡面。改完**必須** terser 成 `app.min.js`，並把 `index.html` 的 `?v=` 版號 +1（快取破除）。
4. **每次部署前，必須直接進遊戲內走完一次完整「進世界」流程並截圖確認畫面**（§3.4）。不要只看檔案與邏輯就宣稱顯示正常；怪物、物件、地面都要在遊戲畫面裡實際看到。
5. 回覆使用者一律用**繁體中文**。使用者已授權完全訪問模式，不需要逐次確認，但仍要克制、不擴張任務範圍。
6. **不要為了速度砍內容**。使用者對「畫質／角色質感跟場景格格不入」極度敏感，曾連續 8 輪要求城鎮／野外美術升級。
7. **掉落要稀有、要有難度**（卡片 2%、金幣少量、蘋果 30%），使用者原話：「掉落物還是要有難度的，玩家才玩得長久」。
8. **「進不去遊戲」是本專案最高頻事故**（發生過至少 5 次）。任何改動都可能拖慢首屏；改完一定要量測進入時間，不能只看「功能正常」。

---

## 1. 遊戲名稱與玩法

**遊戲名稱**：奕語物語（內部 `game: 'yiyu'`，專案 `ro-threejs-prototype`）
**類型**：Ragnarok Online 風格的 2.5D 網頁 ARPG / 單機 MMO-like，跑在瀏覽器裡（three.js 3D 場景 + canvas 精靈表角色），存檔在 `localStorage`，可離線單人玩，也可線上託管分享連結。

### 核心玩法迴圈

1. **選角大廳** → 19 種職業外觀（6 條職業線 × 三階 + 初心者），取名、看職業預覽。
2. **主城「普隆德拉」** → 接主線引導任務、每日懸賞（3 委託）、NPC 商店買賣、裝備精煉、旅館睡一晚（手動推到隔天並補血）。
3. **出城** → 13 張野外地圖／洞穴，打 66 種怪物，取得經驗、Job 經驗、金幣、蘋果、卡片、有孔裝備。
4. **成長** → 升級點 6 項屬性（STR／AGI／VIT／INT／DEX／LUK）、7 棵技能樹配點、裝備穿脫與精煉（+1~+10，+7 金光、+10 烈焰，失敗不損壞）。
5. **轉職 → 轉生** → 一轉／二轉／三轉（`__JOB__`），轉生（`__REBIRTH__`）拿永久加成。
6. **副本**（6 座，收門票費，普通／困難 ×1.8／煉獄 ×3.2）→ 副本 BOSS 專屬掉落表。
7. **世界王**（3 隻，8 分鐘冷卻、存在 5 分鐘、傷害統計、首通榜）。
8. **後期養成** → 威望商店（10 商品）、寵物馴養（上限 8、餵食升級、出戰協戰）、收集冊（卡片／裝備／寵物／榮耀四頁籤 + 5 里程碑）、成就 14 項、稱號 15 個、公會、雇傭兵（AI 隊友）。

### 操作

- 桌機：`WASD`／方向鍵移動、滑鼠左鍵點擊攻擊、`空白鍵` 攻擊最近目標、`1~9` 快捷欄、`Alt+R/D/W/F/C` 開關面板、`I` 背包、`K` 技能。
- 手機：左虛擬搖桿、右側大顆攻擊／技能鈕、右上角系統列（v65 已改兩欄避免擁擠）。
- 死亡：扣經驗與金幣，回重生點（卡普拉重生點可設定），`__DEATH__` 管理懲罰與復活。

---

## 2. 目前完成到哪

### 2.1 版本時間線（近 30 版摘要）

| 版本 | 主要內容 |
|---|---|
| v38 | 13 張地圖、66 怪物、NPC、連線與地圖資料整理 |
| v43–v49 | 19 套職業精靈表上線；法師／弓手線改 16 欄精靈表（2112×924，格 132×154） |
| v50–v57 | 載入速度大作戰：精靈表改 `fetch → blob`（避免 canvas 污染退回內建小人）、三段切幀、`__SHEETPRE__` 並行預抓 |
| v58–v60 | 城鎮／野外美術連 8 輪升級；NPC 精靈化（參考職業角色風格自行生成，不是直接貼圖） |
| v61 | NPC 商店、成就與稱號、每日懸賞、死亡懲罰與復活點 |
| v62 | 屬性與種族系統、背面攻擊／施法動作、AI 隊友（雇傭兵）、首次載入優化 |
| v63 | 公會、圖鑑、怪物資料庫、掉落難度曲線、音效、行動 UX、技能樹 2.0、精煉、披風只在背面 |
| v64 | 死亡處罰細化、重生點、商店收購、面板折疊、載入守衛（`__RETRY__`／`__RESCUE__`） |
| **v65** | **威望商店、副本難度三檔、世界王、寵物馴養、收集冊**（本版交付） |

### 2.2 系統現況

| 系統 | 狀態 | 位置 |
|---|---|---|
| 移動／戰鬥／碰撞／相機 | ✅ 完成 | `app.js` |
| 19 職業外觀＋選角 | ✅ 完成 | `app.js`（`JOB_SHEET` / `ensureSheet`） |
| 技能樹 7 棵、配點、快捷欄 | ✅ 完成 | `app.js`（`__SKILLS__`） |
| 屬性點與種族倍率 | ✅ 完成 | `app.js`（`__ROSTAT__`） |
| 轉職／轉生 | ✅ 完成 | `app.js`（`__JOB__`／`__REBIRTH__`） |
| 13 張地圖＋城鎮 | ✅ 完成 | `app.js` / `worldplus.js` / `townart.js` / `wildart.js` |
| 66 怪物＋掉落＋圖鑑 | ✅ 完成 | `app.js`（`__MOBDB__`／`__MOBDROP__`） |
| 裝備／背包／穿脫／孔洞 | ✅ 完成 | `app.js`（`__ROITEM__`） |
| 精煉系統 | ✅ 完成 | `app.js`（`rateOf`/`costOf`/`showRefine`） |
| 副本 6 座＋難度三檔＋BOSS 掉落 | ✅ 完成 | `app.js` / `endgame.js` / `bossdrop.js` |
| 任務引導 2.0（章節／回報／導航） | ✅ 完成 | `quests.js` / `guide.js` |
| 每日懸賞 | ✅ 完成 | `bounty.js` |
| NPC 商店（買賣） | ✅ 完成（收購價偏低） | `shop.js` |
| 成就 14 / 稱號 15 | ✅ 完成 | `achieve.js` / `title.js` |
| 死亡懲罰與復活點 | ✅ 完成 | `deathpen.js` |
| 公會 | 🟡 基本（建立／加入／聲望，無公會戰） | `guild.js` |
| 雇傭兵（AI 隊友） | 🟡 基本（跟隨＋協戰，無 AI 技能策略） | `merc.js` |
| 寵物 | 🟡 v65 新做（馴服／餵食／協戰，無進化） | `petplus.js` |
| 世界王 | 🟡 v65 新做（傷害統計、首通榜，排行不持久化） | `endgame.js` |
| 收集冊 | ✅ v65 新做 | `collect.js` |
| 音效／BGM | 🟡 基本 | `audio.js` |
| 手機 UX | 🟡 基本（搖桿、大按鈕、安全區） | `mobileux.js` / `mobile.js` |

### 2.3 實測資料規模（本次以 headless 進世界後直接讀全域 API 取得）

- **地圖 13**：普隆德拉（主城）、普隆德拉南門、吉芬魔法森林、夢羅克沙漠、艾爾帕蘭・時鐘塔內部、斐揚樹林・迷藏竹海、天津町・櫻花之城、姜餅城・聖誕雪原、柏伊亞嵐島・海底洞穴、諾可羅德・熔岩洞窟、克雷斯特漢姆・古城騎士團、修道院・無名島遺跡、生體試驗研究所・3樓
- **怪物 66**（`__MOBDB__.count = 66`）；造型分四類：手繪精靈表 12 隻、程式繪製 9 隻、換皮 18 隻、v33 原創精靈表 21 隻＋BOSS 群
- **道具 63**，其中**卡片 19**、**有孔裝備 17**
- **副本 6**：海底神殿(60)｜熔岩洞穴(140)｜劍士之城遺跡(150)｜修道院地下(160)｜生體研究所(180)｜鐘塔四樓(200)（括號為門票費）
- **技能樹 7**：novice／sword／archer／mage／thief／acolyte／priest
- **稱號 15、成就 14、職業外觀 19**
- **美術**：19 張職業精靈表（`assets/char/*_sheet.webp`，`?v=578`）＋ 726 張怪物動畫幀（`assets/embedded/*.webp`）＋ 7 張場景素材（`assets/art/`）＋ 12 個 NPC 圖（`assets/char/npc/`）

---

## 3. 完整程式碼

### 3.1 交付形式與為什麼

完整原始碼在 **`奕語物語_v65.0_完整原始碼.zip`**，813 個檔案、24.7 MB，**一個檔案都沒有省略、沒有截斷**，解壓即可用瀏覽器開。

沒有把程式碼逐行貼在對話裡的原因：核心程式碼共 **34,559 行**，其中 `app.js` 單檔就是 26,186 行／1.1 MB。這種量級的貼上會超出對話視窗、無法維護、複製必然出錯，反而更不安全。改用「整包 zip + 逐檔清單」的方式交付，`manifest.txt` 記錄了每個檔案的路徑、位元組數、行數與 SHA256 前 12 碼，可以逐檔核對「有沒有少」。

### 3.2 檔案結構

```
v432work/
├── index.html                 363 行   單頁入口：19 個隱藏 <img> 預載職業精靈表、載入 7 支 JS、載入守衛
├── css/game.css             1,385 行   全部 UI 樣式（大廳、HUD、面板、手機 media query）
├── _loader.html                        首屏骨架（白屏時先出這個）
├── sw.js                               Service Worker（已停用／保留檔）
├── assets/
│   ├── char/                 19 張 *_sheet.webp（14 MB，職業精靈表 16 欄 × 6 列）
│   ├── char/npc/             12 張 NPC 圖（png + webp）
│   ├── embedded/             726 張怪物動畫幀 webp（雜湊檔名，由 app.js 的 __MOBS_ART__ 對照）
│   └── art/                  7 張場景素材（草、樹、小屋）
└── js/
    ├── three.min.js          613 KB   three.js（r 舊版，勿升級）
    ├── app.js              1.17 MB / 26,186 行  ★核心單體：世界、戰鬥、職業、技能、屬性、背包、精煉、存檔、選角
    ├── app.min.js            704 KB   ← index 實際載入（terser 產物，勿手改）
    ├── worldplus.js          198 KB / 4,696 行  世界擴充：公會、任務、音效、行動 UX、城鎮／野外美術組裝
    ├── _bundle_src.js        237 KB / 5,275 行  ★打包源（多支小模組串接成一支）
    ├── bundle.min.js         166 KB   ← _bundle_src.js 的 terser 產物
    ├── worldplus.min.js      279 KB   ← worldplus.js + bundle.min.js 合併壓縮；index 實際載入
    ├── endgame.js             22 KB /   466 行  v65：威望商店／副本難度／世界王
    ├── petplus.js             10 KB /   201 行  v65：寵物馴養
    ├── collect.js             17 KB /   313 行  v65：卡片擴充＋收集冊
    ├── achieve.js             20 KB /   379 行  成就
    ├── title.js               12 KB /   250 行  稱號
    ├── deathpen.js             8 KB /   182 行  死亡懲罰／復活點
    ├── metaui.js               7 KB /   138 行  系統選單彙整（9 項）、快捷鍵
    └── （已打包進 bundle，無需直接載入）
        atmos / audio / bestiary / bossdrop / bounty / chatlog / codex / collect?
        guide / guild / merc / mobile / mobileux / movefx / perf / pet / quests
        setbonus / shop / townart / townplus / uipolish / wildart / boot-guard
```

> ⚠️ 注意：`js/` 目錄裡那些**沒有被 index.html 直接載入**的檔案（`shop.js`、`bounty.js`、`townart.js`…）仍然是有用的**原始碼**，它們被串進 `_bundle_src.js` 後壓成 `bundle.min.js`。要改它們的行為，改原檔 → 重新跑 §3.3 的打包指令 → 重新壓 `worldplus.min.js`。

### 3.3 建置管線（唯一需要跑的三條指令）

```bash
# ① app.js → app.min.js
cd /home/user/Doubao/chats/38458721679714306/v432work
/tmp/node_modules/.bin/terser js/app.js -c passes=2 -m -o js/app.min.js
# （若 /tmp 被清空：cd /tmp && npm install terser@5）

# ② _bundle_src.js → bundle.min.js
/tmp/node_modules/.bin/terser js/_bundle_src.js -c passes=2 -m -o js/bundle.min.js

# ③ worldplus.min.js = worldplus.js + bundle.min.js
cat js/worldplus.js js/bundle.min.js > /tmp/wp.js
/tmp/node_modules/.bin/terser /tmp/wp.js -c passes=2 -m -o js/worldplus.min.js
```

改完必做：把 `index.html` 對應的 `?v=` 加一（例如 `app.min.js?v=640 → ?v=641`），否則瀏覽器／CDN 會拿舊檔。

**新增一個系統的標準做法（v65 就是這樣做的，建議沿用）**：
1. 開新檔 `js/你的模組.js`，只**包裝**既有全域 API（`__RO3__`／`__SAVE__`／`__ROITEM__`…），不改 `app.js`；
2. 在 `index.html` 的 `scWorld` 之後那段 inline script 的 `q` 陣列加一個檔名（它會在 `load` 後或 3 秒保底動態注入，不佔首屏）；
3. 自己的 CSS 加 `.前綴` 命名空間，手機 media query 記得補 `transform:none !important`；
4. 本機驗證（§3.4）→ 部署（§3.5）→ 交付。

### 3.4 本機執行與測試

```bash
# 靜態伺服器（必須帶 no-store，否則改檔看不到效果）
python3 /tmp/srv.py          # 127.0.0.1:8815
```

用 playwright + chromium 驗證（headless 必要參數，少了 WebGL 起不來）：

```python
b = await p.chromium.launch(executable_path='/usr/local/bin/chromium',
        args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
pg = await b.new_page(viewport={'width':900,'height':600})
await pg.goto('http://127.0.0.1:8815/index.html', wait_until='domcontentloaded')
await pg.wait_for_function('window.__LOBBY__')      # 大廳就緒
await pg.evaluate("__LOBBY__.open()")               # 開大廳
# 依序點：#lbStart → #lbSlots → #lbSlots .lslot → #lbEnter
await pg.wait_for_function('window.__FIRSTFRAME__') # 進入世界並出第一幀
```

**進遊戲驗證（2026-12-22 使用者指示）**：
1. 直接用瀏覽器進遊戲：開始冒險 → 選角/建角 → 進世界 → 走到要驗證的地圖，截圖確認怪物、地面、物件實際顯示。
2. 截圖前等畫面穩定幾秒，避免抓到載入中或舊幀。
3. 首屏時間同時用 `performance.now()` 讀 `window.__SHEETT__` 等標記輔助，不要只憑肉眼。

### 3.5 部署與上線檢查

```bash
cd /home/user/Doubao/chats/38458721679714306/v432work
lark-cli apps +deploy --dir . --app-id app_17kde2gyy9d
# 回傳 ok:true + release_id
lark-cli apps +release-get --app-id app_17kde2gyy9d --release-id <release_id>
# 輪詢到字串 "status": "finished"（含空格）才算真的上線
```

- 這個專案是**多檔結構**，必須用 `--dir .`（不是官方文件建議的單檔 `--file-path`）。
- 部署前把 `*.bak_*` 備份檔移到部署目錄之外（曾因 38 MB 卡部署，清到 26 MB 才順）。
- 上線後用 `present_files` 交付網址，**正文不要貼 online_url 以外的任何東西**（交付規則）。

### 3.6 核心全域 API（新模組只准包裝這些，不要重寫）

| API | 用途／關鍵成員 |
|---|---|
| `__RO3__` | 引擎主體：`player`、`G`、`camera`、`scene`、`TEX`、`renderer`、`toScreen`、`cast`、`ZONE`、`WORLD_MAPS`、`BGM`、`warpTo`、`terrainY`、`makeMonster`、`buildZone`、`hitMonster`、`hurtPlayer`、`respawnPlayer`、`spawnNumber`、`dropLoot`、`allySprite`、`moveTo`、`attackNearest`、`setQuality` |
| `__ROITEM__` | 道具：`ITEMS`、`WORN`、`INV[{id,n}]`、`SLOT_ORDER`、`REFINE`、`refineOf`、`wornBonuses`、`hasHole`、`openInfo`、`openBag`、`startSocket`、`isWorn`、`refresh` |
| `__SAVE__` | 存檔：`auto`、`write`、`snap`、`restore`、`gainExp`、`PROG{lv,exp}`、`onKill`、`onBossKill`、`need`、`setLv`、`VER`、`migrate` |
| `__SKILLS__` | 技能：`S{pt,lv,spent,tab,sel}`、`T`（7 棵樹）、`def`、`lv`、`open`、`learn`、`reset`、`jobReset`、`use`、`hdef`、`info`、`maxLv`、`castProgress`、`onLevelUp`、`critBase`、`drawHotIcon` |
| `__JOB__` / `__REBIRTH__` | 轉職／轉生：`snap`、`applyLook`、`INDX` |
| `__ROSTAT__` | 屬性與種族倍率：`STAT.base`、`STAT.points`、`opacityMul`、`dmgTakenMul` |
| `__MOBDB__` | 怪物資料庫：`table`、`get`、`keys`、`traitsOf`、`elemMul`、`audit`、`count` |
| `__MOBDROP__` | 掉落查詢：`roll`、`info` |
| `__BOSS__` | 場上 BOSS：`onZone`、`onKill`、`spawnBoss`、`status` |
| `__DUNGEON__` | 副本：`list()`（含 fee／建議等級／BOSS／HP／屬性） |
| `__DIF__` | v65 副本難度：3 檔倍率，包裝 `makeMonster`／`hitMonster` |
| `__REP__` / `__QUEST__` | 聲望／威望（存在 `roQuest_v1.rep`）與任務 |
| `__REPSHOP__` | v65 威望商店（10 商品，扣威望要寫回 LS 並同步 `__QUEST__.state.rep`） |
| `__WB__` | v65 世界王（8 分鐘冷卻、5 分鐘存在、首通榜 `roWB_v1`） |
| `__PET__` / `__PETX__` | 寵物（跟隨）／v65 馴養（上限 8、餵食、協戰） |
| `__COL__` | v65 收集冊（卡片／裝備／寵物／榮耀） |
| `__ACH__` / `__TITLE__` / `__DEATH__` | 成就／稱號／死亡懲罰（`list` 是**陣列**不是函式） |
| `__SHOP__` / `__TOWNPLUS__` | 商店；城鎮面板（`openInn`／`openDaily`／`openDungeon`） |
| `__ATMOS__` / `__TOWNART__` / `__WILDART__` | 大氣（晝夜、燈光）／城鎮美術／野外美術 |
| `__CODEX__` / `__BESTIARY__` / `__BOUNTY__` | 圖鑑／怪物誌／每日懸賞 |
| `__CHAT__` / `__AUDIO__` / `__PERF__` / `__MOVEFX__` / `__UIPOLISH__` / `__METAUI__` | 聊天／音效／效能／移動特效／UI 打磨／系統選單 |
| `__DROPLUCK__` / `__MERC__` / `__GUILD__` / `__GUIDE__` | 掉落幸運／雇傭兵／公會／引導 |

> 這些 `__XXX__` **不是頁面載入就有**，是「進世界」時才建立。早期曾誤判「技能樹不存在」，就是在大廳階段去讀 `__SKILLS__`。

### 3.7 關鍵資料結構

**職業精靈表**（`app.js` ≈12394 行 `JOB_SHEET`，`ensureSheet` 切幀）
- 19 套，**16 欄 × 6 列**；法師／弓手線新版為 2112×924、每格 132×154。
- 版面：正面 4 + 正面側走 4 + 背面 4 + 背面側走 4；法／弓線必須顯式寫 `dirMode:'frontback'` + `frames4:true`，否則寬度 ≥2000 會被誤判成 8 方向。
- 載入方式：`fetch → blob → URL.createObjectURL`（避免跨網域污染 canvas 導致 `getImageData` 直接退回內建小人）。
- 三段建置把「看到角色」壓到最短：① 只切正面待機 4 幀 → ② 90ms 後補四方向 16 幀 → ③ 進遊戲後閒置時逐動作補齊。

**怪物**（`app.js` ≈4300 行 `T` 表）
```js
green_slime: { cn:'綠芽史萊姆', lv:3, hp:140, atk:14, spd:2.2, rng:1.5,
               aggro:0, size:1.9, rate:2.3, art:{kind:'sheet', ref:'green_slime'} }
```
`art.kind`：`sheet`（手繪精靈表，`__MOBS_ART__[ref].idle` 是幀陣列）／`drawn`（程式繪製或換皮）。
掉落定義：`DROP_DEF = { coin:1, apple:0.3, card:0.02 }`（卡片 2%，刻意做稀有）。

**存檔**（`app.js` ≈15857 行 `snap()`；`SAVE_VERSION` 目前 3）
```js
{ v:1, ver:3, game:'yiyu', at, name, map, lv, exp, hp, sp,
  base:{str,agi,vit,int,dex,luk}, points, gold, apple, card,
  inv:[{id,n}], worn:{…}, items:{genN:…}, hb:[…],
  job, sk, town, rb, q, gd, ac, tt, dt }
```
只存 `gen*`（隨機生成）裝備的完整定義，固定道具靠 id 還原 → 控制 `localStorage`（5 MB 上限）體積。

**localStorage 鍵**：`roSave_v1`、`roQuest_v1`（任務＋威望）、`roSlot*`（選角槽）、`roSkill_v1`、`roJob_v1`、`roStat`、`roTitle_v1`、`roAch_v1`、`roDeath_v1`、`roDif_v1`、`roWB_v1`、`roPet_v1`、`roCol_v1`、`roCodex_v1`、`roGuild_v1`、`roGuildRep_v1`、`roDaily_v1`、`roBounty_v1`、`roMerc_v2`、`roMercProg_v1`、`roGuide_v1`、`roChatFold_v1`、`roPanelFold`、`roVol_v1`、`roQualUser`。

### 3.8 美術管線

| 資產 | 規格 | 生成方式 |
|---|---|---|
| 職業精靈表 19 張 | 16 欄 × 6 列，2112×924 / 1365×736，RGBA webp | AI 生成後手動排版成表；`?v=578` |
| 怪物動畫幀 726 張 | 每隻怪 4~6 幀 idle + 動作，8~16 KB/張 | AI 生成，雜湊檔名，`__MOBS_ART__` 對照 |
| NPC 12 張 | 參考職業角色風格「自行生成類似精靈圖」，不是直接貼職業表 | 使用者明確要求過不能直接複用 |
| 場景素材 | 草 3、樹 3、小屋 1 | AI 生成 |

**美術紅線**（都是使用者明確否決過的）：正面披風（只要背面）、大面積模糊光暈、additive 霓虹、`mix-blend-mode:multiply`、canvas 掛 CSS filter。

---

## 4. 還沒做完的功能

### P0（會影響留存，建議優先）
1. **雲端存檔／帳號**：現在只有 `localStorage`，換裝置、清快取、無痕模式都等於歸零。
2. **世界王傷害排行榜持久化**：目前只有首通榜，`roWB_v1` 沒存完整傷害排行。
3. **寵物進化／寵物技能**：只有馴服、餵食、協戰三件事。
4. **公會功能只到「建立＋加入＋聲望」**：沒有公會任務、公會倉庫、公會戰。
5. **拍賣場／玩家交易**：完全沒有（`__SHOP__` 只對 NPC）。

### P1（內容深度）
6. **主線劇情只到前兩章**（`quests.js` + `guide.js`），第三章之後沒有。
7. **職業平衡未驗證**：19 職業共用一套技能樹骨架，三轉差異靠數值，沒有專屬技能動畫。
8. **副本只有 6 座、機制單一**（都是打 BOSS，沒有機制型副本：踩機關、限時、護送）。
9. **成就只有 14、稱號 15**，覆蓋率偏低。
10. **音效只有基礎 BGM／SFX**，沒有環境音、腳步聲分材質、戰鬥打擊層次。

### P2（體驗／工程）
11. **手機橫屏未專門適配**（只有直屏安全區處理）。
12. **無多語系**（全繁中硬編碼在 HTML／JS 字串裡）。
13. **無無障礙**（字級、對比、鍵盤全操作）。
14. **`app.js` 26,186 行單體檔未拆分**：任何改動都是全域風險，建議下一階段按「世界／戰鬥／職業／背包／存檔」拆模組，但**拆分屬於高風險重構，必須逐步做且每步都上線驗證**。
15. **無自動化測試**：目前全靠 headless 手動腳本（`/tmp/t6*.py`），沒有 CI。

---

## 5. 已知 bug 與已知風險

### 5.1 真 bug（尚未解或只緩解）

| # | 現象 | 狀態／原因 |
|---|---|---|
| 1 | 首次進入偶發「白等」20~40 秒 | **只緩解未根治**。根因是託管 CDN 邊緣節點冷啟動 TTFB 過長，`onerror` 永遠不觸發。現有 `__RESCUE__`：15 秒還沒齊就把未載完的 script 換 `?rt=` 重發（換一次快取抽籤）；`boot-guard.js` + `_loader.html` 給可見提示。 |
| 2 | 威望商店扣威望 | 威望存在 `roQuest_v1.rep`，扣款**必須同時**寫回 localStorage 與 `__QUEST__.state.rep`，漏一處就會出現「顯示有威望但買不了」或「買了沒扣」。 |
| 3 | `__TITLE__.list` / `__ACH__.list` 是**陣列不是函式** | 曾因寫 `T.list()` 直接 TypeError。任何新模組讀它們都要 `Array.isArray()` 判斷。 |
| 4 | 世界王擊殺被重複計數 | 已修（`wbTick` 只負責清場，計數交給 `wbOnHit`），但**同類競態仍可能出現在其他「tick + 事件」雙路徑**，新功能要小心。 |
| 5 | iOS Safari blob 記憶體 | 19 張精靈表 + 726 幀如果用 blob 全展開會吃記憶體，目前靠「需要才切幀」控住；大量預載新圖時要複測。 |
| 6 | `localStorage` 5 MB 上限 | 存檔只存 `gen*` 裝備就是為了這個；若未來加「裝備外觀/染色/歷史紀錄」要重新評估，寫入失敗目前只 `tip` 提示。 |

### 5.2 已修（不要再「修」一次）

- 巫師打怪／超魔導師上下走「腳不見」→ `JOB_SHEET` 顯式 `dirMode:'frontback'` + `frames4`。
- 法師三職武器被擋 → 疊加層順序（武器層在身體層之後繪製）。
- 盜賊類角色整個消失 → 精靈表切幀與 `dirMode` 判斷修正，`walkSide` 逐職業宣告。
- 帽子高度、城鎮 NPC 質感、進副本後外觀 → 已於 v6x 處理。
- 正面披風很醜 → 改為**只在背面顯示**（側面保留）。
- `hookRep()` 用 `cloneNode(false)` 把按鈕文字整個弄丟 → 移除 clone。
- 寵物餵食分支用到作用域外的 `need` → 改 `expNeed(lvOf(pt))`。
- `.eg` 面板手機被 `translate(-50%,-50%)` 推出左邊界 → media query 補 `transform:none !important`。
- 首次進遊戲角色顯示慢 → fetch→blob、`__SHEETPRE__` 並行預抓、三段切幀、`priority:'low'`，已優化到當前架構極限。
- 懸賞面板打開關不掉、中間訊息擋路 → `closeAll()` 面板互斥 + 訊息區可折疊。

### 5.3 驗證方式（2026-12-22 更新）

1. 顯示是否正常，一律直接進遊戲內看畫面並截圖確認，不再以「環境限制」為由跳過。
2. 截圖前等畫面穩定；若截到載入畫面或舊幀，重截一次再判斷。
3. 線上 CDN 302 到 signed URL，`<img src>` 抓圖會卡十幾秒 → 所以我們才改 `fetch → blob`。

### 5.4 高風險操作黑名單（都是實測過的死路）

正面披風、大面積模糊光暈、additive 霓虹、`mix-blend-mode:multiply`、canvas 掛 CSS filter、把職業精靈表直接貼成 NPC、Service Worker 接管、AVIF 精靈表、PIL 重壓 webp、`.js` 加 `defer`、three.js 內聯進 HTML、Chrome DoH、`--host-resolver-rules`。

---

## 6. 附錄：接手第一天建議流程

```bash
# 1. 解壓
unzip 奕語物語_v65.0_完整原始碼.zip -d yiyu && cd yiyu
# 2. 起本機伺服器
python3 -m http.server 8815 --bind 127.0.0.1     # 或沿用 /tmp/srv.py（帶 no-store）
# 3. 瀏覽器開 http://127.0.0.1:8815/index.html，確認能進世界、能看到角色與怪物
# 4. 對照 manifest.txt 確認檔案數 813，逐檔 sha256 前 12 碼一致
# 5. 挑一個 P0 項目動工；動手前先讀 §0 與 §3.3 的建置管線
```

**接手時最該先確認的三件事**：① 進世界要幾秒（`window.__FIRSTFRAME__` 時間戳）；② 19 職業外觀是否都正確（尤其法師／弓手線的背面與側走）；③ `localStorage` 存檔能不能正常寫入與還原（`roSave_v1`）。

---

*文件結束。這份文件配合 `奕語物語_v65.0_完整原始碼.zip` 與 `manifest.txt` 使用，即可無損接手。*
