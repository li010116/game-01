# 《纯爱战神：紧急拆雷》AI 图片素材制作清单与提示词

游戏**已内置全套高清矢量二次元立绘与场景**，开箱即可直接运行与测试。
当你想把美术升级成精美的 AI 手绘/赛璐璐二次元画风时，只需按下方清单生成图片，放进 `assets/art/` 目录，然后执行：

```bash
node scripts/sync-art.mjs
```

游戏会自动识别并无缝切换为你放入的高清图片，且 `node scripts/build.mjs` 会自动把它们哈希并打包进 Bilibili Toy 发布 ZIP。

---

## 推荐制作顺序（按收益从高到低）

| 优先级 | 素材内容 | 放入路径与文件名 | 建议尺寸 / 格式 | 在游戏中出现的位置 |
| :---: | :--- | :--- | :--- | :--- |
| ★★★ 必做 | **星野樱 8 种表情头像** | `assets/art/expr-happy.jpg`<br>`assets/art/expr-blush.jpg`<br>`assets/art/expr-pout.jpg`<br>`assets/art/expr-panic.jpg`<br>`assets/art/expr-cry.jpg`<br>`assets/art/expr-shock.jpg`<br>`assets/art/expr-smug.jpg`<br>`assets/art/expr-love.jpg` | 每张 `256×256` 或 `512×512`<br>正方形 JPG/PNG | **全程可见！** 下方 Galgame 对话栏女主实时表情框 |
| ★★★ 必做 | **星野樱全身立绘（透明底）** | `assets/art/standing.png` | `800×1200` 透明底 PNG | 结局《纯爱战神执勤评估书》海报右侧主视觉 + 章节过场 |
| ★★☆ 强烈推荐 | **星野樱 4 张 Q 版贴纸（透明底）** | `assets/art/chibi-welcome.png`<br>`assets/art/chibi-cheer.png`<br>`assets/art/chibi-panic.png`<br>`assets/art/chibi-blush.png` | 每张 `512×512` 透明底 PNG | Lv.1 迎宾、过关弹窗印章、章节插画、结局证书角标 |
| ★★☆ 强烈推荐 | **2 张主场景背景图** | `assets/art/bg-sakura.jpg`<br>`assets/art/bg-sunset.jpg` | `1080×1920`（竖屏 9:16）JPG | 白天「春日樱吹雪」主题背景 & 黄昏「放学后晚霞」主题背景 |
| ★☆☆ 锦上添花 | **夏日祭烟花夜空背景** | `assets/art/bg-fireworks.jpg` | `1080×1920` JPG | 第 4 章夏日祭与 Lv.15 烟花大会专属氛围背景 |
| ★☆☆ 锦上添花 | **黄毛转校生搞笑半身像（透明底）** | `assets/art/rival-blonde.png` | `512×640` 透明底 PNG | Lv.5《把黄毛转校生拖出镜头》被玩家拖拽的搞笑反派 |

> **小贴士（体积控制）**：Bilibili Toy 建议总包体越轻加载越快！头像 JPG 压到 `25–50KB/张`，背景 JPG 压到 `120–250KB/张`，透明底立绘/Q 版 PNG 压到 `150–350KB/张`，总包体可以控制在 2–3MB 以内秒开。

---

## 统一角色设定锚点（保持多图画风一致的关键！）

在生成每一张星野樱相关图片时，**保持以下核心角色特征词不变**（先生成 1 号设定图作为图生图/角色一致性参考图效果最佳）：

- **中文特征词**：17岁日系美少女「星野樱」，及腰柔顺黑长直发、齐刘海两侧自然垂落鬓角发丝，头顶左侧佩戴一枚精致的粉白色樱花发卡，澄澈清透的琥珀樱粉色大眼睛，身穿经典深藏青色日本校园水手服、白色水手领带双白条纹、胸前系着樱花粉色蝴蝶结领结，日系 Galgame 现代恋爱番剧赛璐璐厚涂画风，柔和青春光影，高精致度，无文字水印。
- **English Consistency Prompt**：
  `1girl, solo, Hoshino Sakura, 17-year-old Japanese anime high school girl, long silky straight jet-black hair reaching waist with neat hime-cut side locks and blunt bangs, delicate pale pink sakura blossom hairclip on left side of bangs, sparkling clear sakura-amber eyes, wearing classic navy blue Japanese sailor school uniform with crisp white collar, double white stripes, and sakura-pink ribbon bow tie, modern high-budget anime romcom visual novel CG art style, crisp cel shading with luminous soft lighting, vibrant clean colors, masterpiece, best quality, no text, no watermark`

---

## 分图直接可用提示词（支持 Gemini Imagen / Midjourney / NovelAI / 即梦）

### 1. 角色基准设定图（用于后续垫图锁定一致性）

**中文提示词**：
> 日系校园恋爱番剧角色设定图，17岁黑长直青梅竹马美少女「星野樱」，柔顺黑长直发及腰，左侧别着一枚粉白樱花发卡，大而明亮的樱粉琥珀渐变双眸，身穿深藏青色水手服配樱花粉领结、百褶裙、白色过膝袜与棕色乐福鞋。干净纯白背景，正面微笑半身特写+全身站姿参考，现代高品质 Galgame 立绘画风，清新明亮的赛璐璐光影，线条干净利落，极高细节，无文字，无水印。

**English Prompt**：
> `anime character design sheet, 1girl, Hoshino Sakura, 17-year-old Japanese high school childhood friend heroine, long straight silky jet-black hair reaching waist, small pale pink cherry blossom hairclip on the left bangs, expressive bright sakura-amber eyes, navy blue sailor school uniform with pink ribbon bow, pleated navy skirt, white knee-high socks, brown loafers, front view full body standing pose with gentle warm smile, clean pure white background, modern Japanese visual novel key art style, Makoto Shinkai and Kyoto Animation inspired luminous lighting, crisp lineart, vibrant pastel colors, masterpiece, no text, no watermark`

---

### 2. 全身立绘 `assets/art/standing.png`（需抠图去白底保存透明 PNG）

**中文提示词**：
> 单人全身立绘，二次元黑长直美少女「星野樱」（与参考图完全一致：及腰黑长直、左侧粉白樱花发卡、藏青水手服配樱花粉领结与百褶裙），姿态轻盈活泼，双手在胸前轻握、微微侧身歪头露出温柔甜美又带点羞涩的微笑，裙摆和长发被春风轻轻吹起，周围点缀几片淡淡的樱花瓣。纯白纯色背景以便抠图，全身从头顶到鞋底完整入画无裁切，现代高预算 Galgame 官方立绘画风，高清细节，无文字无水印。

**English Prompt**：
> `full body standing character sprite, 1girl, solo, Hoshino Sakura, identical character design: long silky straight jet-black hair, pink sakura blossom hairclip on left bangs, sakura-amber eyes, navy blue Japanese sailor uniform with pink ribbon tie, navy pleated skirt, white socks, brown loafers, charming gentle pose slightly turned with hands clasped near chest and soft sweet shy smile, hair and skirt gently swaying in spring breeze, pure solid white background #FFFFFF for easy cutout, full figure from head to shoes completely inside frame, modern anime visual novel tachie art style, crisp lineart, luminous soft anime shading, masterpiece, no text, no watermark --ar 2:3`

---

### 3. 八种表情差分九宫格/四乘二表（裁切成 8 张 `assets/art/expr-*.jpg`）

> 建议一次生成 **4 列 × 2 行** 表情表（比例 `2:1`），然后均分裁成 8 张正方形保存为对应的 `expr-*.jpg`！

**中文提示词**：
> 同一位二次元黑长直美少女「星野樱」（及腰黑长直发、左侧粉白樱花发卡、藏青水手服配粉领结）的 **4列×2行共8格表情差分头像表**，每格均为精致的肩部以上正面半身特写，柔和淡粉樱花光晕纯浅色背景，画风完全统一，现代高品质 Galgame 对话头像风格，无任何文字与边框标签：
> - 第1行第1格（`expr-happy`）：温柔元气的甜美微笑，眼中带星光
> - 第1行第2格（`expr-blush`）：极度害羞满脸通红、眼神躲闪、脸颊冒出淡淡小蒸汽
> - 第1行第3格（`expr-pout`）：傲娇鼓起腮帮子、微微偏头吃醋的小表情
> - 第1行第4格（`expr-panic`）：慌张流冷汗、双手抬起手足无措的危机表情
> - 第2行第1格（`expr-cry`）：眼眶泛红含着晶莹泪花、楚楚可怜的委屈胃痛预警表情
> - 第2行第2格（`expr-shock`）：瞳孔地震、嘴巴微张、大吃一惊的搞笑震惊表情
> - 第2行第3格（`expr-smug`）：得意叉腰、微微眯眼坏笑的自信傲娇表情
> - 第2行第4格（`expr-love`）：眼睛变成闪亮亮粉色星星眼、双手捧脸幸福爆棚的纯爱胜利表情

**English Prompt**：
> `4x2 grid of 8 square anime character expression portraits, same character Hoshino Sakura (long straight black hair, pink sakura hairclip on left bangs, sakura-amber eyes, navy sailor uniform with pink ribbon), shoulders-up close-up portraits, clean soft pastel cherry-blossom cream background, modern Japanese Galgame dialogue portrait art style, strictly no text, no labels, no numbers:
> Row 1 Col 1: warm gentle happy smile, sparkling eyes;
> Row 1 Col 2: heavy crimson blush across cheeks, shy averted gaze, tiny cute anime steam puffs;
> Row 1 Col 3: tsundere puffed cheeks pout, slightly jealous cute glare;
> Row 1 Col 4: flustered panic expression, anime sweat drop, wide worried eyes;
> Row 2 Col 1: teary glistening eyes, sad vulnerable puppy-dog expression;
> Row 2 Col 2: comical shocked expression, wide eyes, small open mouth, surprised lines;
> Row 2 Col 3: confident smug grin, half-lidded teasing eyes, proud attitude;
> Row 2 Col 4: ecstatic starry pink heart eyes, hands on glowing cheeks, pure love victory bliss;
> crisp cel shading, high consistency across all 8 panels, masterpiece --ar 2:1`

---

### 4. 四张 Q 版贴纸（生成 2×2 格子后裁切并去白底保存 `assets/art/chibi-*.png`）

**中文提示词**：
> 同一位黑长直水手服美少女「星野樱」（左侧粉白樱花发卡、藏青水手服、粉领结）的 **2×2 四格超可爱二头身 Q 版贴纸合集**，粗细均匀的深棕圆润描边，纯白背景方便抠图，日系 LINE 贴纸/周边徽章风格，无文字无水印：
> - 左上（`chibi-welcome`）：开心地挥手打招呼，另一只手举着一支写有爱心图案的粉色小旗子
> - 右上（`chibi-cheer`）：高举双手跳跃欢呼，周围飘散粉色樱花花瓣和小星星
> - 左下（`chibi-panic`）：抱着头原地打转流汗慌张，头顶有一个亮起的红色小警报灯
> - 右下（`chibi-blush`）：双手捂着通红的圆脸蛋，头顶呼呼冒着白色可爱蒸汽和一颗粉红小爱心

**English Prompt**：
> `2x2 grid of 4 adorable super-deformed chibi stickers of the same anime girl Hoshino Sakura (long black hair, left pink sakura hairclip, navy sailor uniform with pink bow), thick clean warm-brown outlines, vibrant flat cel shading, isolated on pure solid white background #FFFFFF, cute Japanese sticker pack style, strictly no text:
> Top-left: cheerful waving pose holding a cute pink pennant flag with a heart icon;
> Top-right: jumping joyfully with both hands raised, surrounded by pink sakura petals and sparkles;
> Bottom-left: comically panicking holding head with sweat drops and a tiny glowing red warning siren on head;
> Bottom-right: covering bright red blushing chubby cheeks with both hands, cute white steam clouds and floating pink heart above head;
> centered in each quadrant with generous white margin, masterpiece --ar 1:1`

---

### 5. 背景图 A：春日樱吹雪坡道 `assets/art/bg-sakura.jpg`（竖屏 9:16）

**中文提示词**：
> 竖版日系恋爱动画电影背景插画，春季清晨的日本高中樱花坡道，道路两侧盛开着漫天粉白樱花树，微风吹起轻盈飘落的樱花花瓣，澄澈的淡蓝渐变天空飘着柔软白云，远方隐约可见校园教学楼与电车铁道，阳光透过花枝洒下温柔的丁达尔光斑。新海诚与京都动画风格的清透青春空气感，画面中心略微留白柔焦方便叠加 UI 卡片，无人物，无文字，无水印。

**English Prompt**：
> `vertical anime background illustration, scenic Japanese high school hillside road in spring morning, lush blooming pale-pink cherry blossom trees arching overhead, delicate sakura petals drifting in sunlight, crystal clear sky-blue gradient with fluffy clouds, distant school building and hillside town, dreamy lens flare and soft dappled sunlight, Makoto Shinkai and Kyoto Animation aesthetic, clean atmospheric perspective, slightly soft airy center for mobile UI overlay, no characters, no people, no text, no watermark --ar 9:16`

---

### 6. 背景图 B：放学后夕阳天台 `assets/art/bg-sunset.jpg`（竖屏 9:16）

**中文提示词**：
> 竖版日系校园恋爱番背景插画，放学后黄金时刻的日本高中教学楼天台，铁丝网护栏被炽热温暖的橘红与暮紫渐变晚霞染成金色，天边燃烧着浪漫的云海与淡淡的初星，远处城市剪影与河面泛着橘金波光，微风吹过几片晚霞映照的樱花瓣。极度唯美浪漫的新海诚风剧场版背景，构图大气柔和适合手机竖屏 UI 背景，无人物，无文字，无水印。

**English Prompt**：
> `vertical anime background illustration, Japanese high school rooftop at magical golden hour sunset, chain-link fence glowing in warm amber-orange and twilight rose-violet sky, dramatic painted sunset clouds with first faint evening stars, distant riverside town silhouette shimmering in golden light, romantic nostalgic anime romcom atmosphere, Makoto Shinkai film background art quality, clean composition for mobile vertical UI backdrop, no characters, no people, no text, no watermark --ar 9:16`

---

### 7. 背景图 C（可选）：夏日祭烟花夜空 `assets/art/bg-fireworks.jpg`（竖屏 9:16）

**中文提示词**：
> 竖版日系恋爱番剧高潮场景背景，夏夜深靛蓝色星空下盛大绽放的金色、樱粉与天蓝色烟花，下方是温暖灯火点亮的日本神社石阶与祭典红色灯笼，夏夜微风与璀璨火花光晕，极度梦幻浪漫的二次元剧场版背景画风，无人物，无文字，无水印。

**English Prompt**：
> `vertical anime background illustration, Japanese summer festival night sky over hillside shrine, magnificent glowing golden, sakura-pink and sky-blue fireworks blooming in deep indigo starry sky, warm glowing paper lanterns along shrine stone steps below, dreamy bokeh light particles, romantic anime romance climax atmosphere, Makoto Shinkai art style, no characters, no text, no watermark --ar 9:16`

---

### 8. 搞笑反派（可选）：黄毛转校生 `assets/art/rival-blonde.png`（透明底 PNG）

**中文提示词**：
> 二次元校园恋爱喜剧搞笑男配角半身立绘，「轻浮自恋的黄毛转校生」，夸张耀眼的金色刺猬头刘海、戴着半拉下来的粉色反光墨镜、嘴角叼着一朵红玫瑰、穿着敞开领口的白色学园制服西装，单手比出油腻“wink手枪”手势，周围冒着夸张的闪光特效。纯白背景方便抠图，日系喜剧动漫赛璐璐风格，无文字，无水印。

**English Prompt**：
> `anime romcom comedic rival male character half-body sprite, flashy overly dramatic blonde transfer student guy with spiky golden hair, cool tinted sunglasses lowered slightly, winking smugly while holding a red rose between teeth, flashy open white academy blazer, cheesy finger-gun pose with exaggerated manga sparkle effects, isolated on pure solid white background #FFFFFF, crisp funny anime cel-shaded style, no text, no watermark --ar 3:4`
