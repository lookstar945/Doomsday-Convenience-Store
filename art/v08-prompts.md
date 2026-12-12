# 长街商会美术制作记录

本版使用内置 ImageGen 的参考图编辑功能，生成三张原创 PNG。工具没有返回底层模型版本名。游戏里的菜单、客流、比分、行情与徽章名称由界面绘制。下列代码块为实际英文提示词。

## 长街开市

[长街商会标题原图](../public/guild.png) 沿用[原版标题](../public/title.png)里的店主、橘猫、招牌和雨后的街道。金色天平和两家邻铺呼应本版的经营竞赛。主菜单放在左侧的暗巷，商会横幅也采用这张图。

```text
Use case: precise-object-edit. Full bleed original Chinese pixel RPG title background, widescreen 16:9. Image 1 is our title scene and edit target. Keep recognizable shopkeeper, cat, clothing, the red-and-cream awning, same charming hand-placed retro pixels, wet pavement, petrol blues and radiant deep amber windows. Preserve exact existing 5-character text on the cream shop sign “末日小卖部” and absolutely NO other text. Replace the setting with the prosperous lantern market of this post-blackout neighborhood. Compose with different perspective! Show our shop and two nearby smaller competing stalls grouped tightly on the RIGHT. Make the nearest a warmly lit corner shop with its doorway toward us at right. A lively handsome middle-aged tousled dark-haired bearded shopkeeper wearing teal and a leather apron and the ginger cat are LARGE in the foreground at the right-hand outdoor shop counter. He's holding up a gleaming brass balance scale, looking down with a smile at a few golden coins and tokens on the table. Nearby the cat playfully taps one coin. Behind him: hanging lanterns, crates of produce, roofs, a small cloth awning with the gold silhouette emblem of wheat and a green pennant with a teacup. Strings of lanterns curve into the distance. Rich depth with distant blue ruins and a few tiny gold fireworks toward top right reflected in street puddles. Make picture element positions: all focal objects are in the right 60%, below the top 10%. The LEFT 40% is an uncluttered shadowy low contrast indigo alley and empy navy sky with soft silhouettes for overlaid buttons. No UI, buttons, HUD, frame, watermark, typography or extra lettering. Night scene, detailed and crisp illustrated high-end 16-bit style with dark contours, no painterly blur.
```

## 三家店铺

[谷仓街、钟楼巷和茶花里](../public/shops.png) 参考[原版标题](../public/title.png)。三幅街景从上到下排列，红色麦穗、蓝色钟面和绿色茶具分别对应三家商店与三组收藏。界面按画面位置取景。

```text
Use case: precise-object-edit. Input 1 is our Chinese pixel art shop game background, edit target. Transform this illustration into a sheet of THREE separate wide storefront panoramas, all in this same magical, intensely detailed 16-bit pixel game art style, sharp dark contours, rich warm lights and jewel toned blue shadows. TALL PORTRAIT sheet, overall aspect ratio 4:5. EXACTLY THREE full-width horizontal strips of the SAME HEIGHT, stacked vertically touching edge to edge. Top third = one location, middle third = another location, bottom third = third location. Equal sections divided at y=33.33% and y=66.67%. Each picture fills its strip, no borders, no spaces, no text, NO Chinese characters, letters, numbers, logos, or lettering of any sort. The new stores don't have any words on them. No people, animals, UI or watermarks. Every strip is a different Chinese shop seen head-on from just outside at eye level, open for business in a charming lantern-lit night market after the city blackout, shelves and wares and small dangling lanterns. Bring the scale close, front and center. No road, sky or large ground area. Readable immediately even when scaled down to 240 pixels wide.
TOP 1/3: abundant old grain merchant with an OXBLOOD RED silk canopy, brightly lit lanterns, an oval carved gold wheat-sheaf symbol in the middle above the counter, many baskets of golden grain, red fruit and heaps of rice. Warm amber wheat theme.
MIDDLE 1/3: busy cobalt BLUE clockmaker's small shop, warm lamps hanging down, an iconic large round clock in center surrounded by brass cogs, vintage radios, small clocks and toy trains, blue and bronze bunting.
BOTTOM 1/3: serene JADE GREEN tea shop, pale mint and white curtains with teapot symbol in center, bonsai, rows of ceramic green white porcelain teapots, pots of jasmine, tea steam curling, and bamboo.
Cinematic pixel art with handcrafted clustered pixel highlights, colors matching input. Make all three strips full, beautiful, distinct and even.
```

## 九枚珐琅徽章

[透明徽章图集](../public/pins.png) 参考[工坊物品](../public/wares.png)。每行对应一家店铺，每列对应一个胜场门槛。`node art/measure.mjs` 读取透明通道，测出每枚徽章的显示区域，写入 [frames.json](../src/frames.json)。明暗、解锁光晕与缩放在游戏里完成。

```text
Use case: precise-object-edit. Image 1 is the existing inventory sprite sheet of our original cozy pixel-art shop RPG. Replace ALL objects. Make an evenly spaced 3 columns x 3 rows square sprite sheet of NINE collectible enamel pins, NOT the existing 4 columns. Fully transparent background like image 1 with clean alpha channel. Same precise silhouette outlines, dark contours, beautiful amber glints, richly saturated colors, illustrated pixel-art item quality as original. Each pin is a SINGLE extremely legible small collectible brooch, front view, gold cloisonné outer rim tracing its silhouette. No circular background behind the pin, each silhouette is unique. Each object fits inside central 76% of its own equally sized invisible SQUARE tile; leave wide transparent gutters. CENTER at x=16.7%,50%,83.3% and y=16.7%,50%,83.3%. Uniform sizes. Nine, no more and no less. No writing or words, labels, numbers, cell outlines, watermarks, backdrop, shadows or glow outside silhouettes.
Top row left to right with red amber palette: 1) two golden wheat ears tied with a ruby red bow. 2) Round red traditional hanging lantern with gold tassel. 3) Adorable ginger tabby cat holding a gold coin.
Middle row left to right with deep blue and brass palette: 4) a brass cogwheel with blue center gem. 5) small blue enamel vintage windup clock with a pair of brass bells on top, clock hands only, no digits. 6) tiny midnight-blue steam locomotive with golden smokestack seen 3/4 angle and a puff of white steam.
Bottom row left to right in green turquoise: 7) emerald tea sprig with three fresh leaves. 8) porcelain jade-green teapot with a white flower. 9) white jade bunny curled up inside golden crescent moon with a teal gemstone.
Overall grid MUST be 3 by 3 equal, each object isolated on true transparency.
```
