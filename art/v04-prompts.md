# 街巷寻宝 · 场景和家具制作记录

本轮用内置 ImageGen 做参考图编辑。保留原始 PNG，游戏在运行时载入，未重绘旧版素材。家具图集按四列三行切帧，`art/measure.mjs` 测量每格的透明边界，输出至 `src/frames.json`。

## [家具和拾取物图集](../public/furnish.png)

参考 [原始物件图集](../public/objects.png)，开启透明背景。

Edit this original transparent isometric shop props sprite atlas. KEEP the same retro crisp hand-painted pixel art RPG style, materials, top-down 3/4 isometric angle, exact equally spaced 4 columns x 3 rows layout but replace every object. All twelve props are separate whole cute miniatures, detailed warm highlights, rich jewel colors, dark sepia ink contours, bold readable silhouettes. Transparent background, no shadows, nothing touching, no frames, generous transparent margins all around each object inside each cell. No text, no letters, no floor. TOP ROW from left to right: (1) low walnut display shelf full of colorful snack packets, (2) a glowing vintage brass standing floor lamp with honey-colored pleated lampshade, (3) a leafy potted kumquat tree with many orange fruits in blue porcelain pot, (4) a flat round red and ochre floral woven rug drawn as a very flattened horizontal ellipse as seen in isometric perspective. MIDDLE ROW: (1) a cozy small wicker cat bed with a folded turquoise blanket, no cat, (2) a beautiful antique gramophone with a golden horn on dark walnut box, (3) rectangular illuminated turquoise aquarium containing two orange goldfish, (4) a forest green tufted loveseat with an orange cushion. BOTTOM ROW: (1) a vintage brown leather suitcase covered with colorful stickers, (2) a basket of ripe red tomatoes, (3) a steel blue water canister with handle and brass cap, (4) open bright red toolbox with spanners and gears. Keep every item well within its own cell with plenty of empty space. Exactly 12 objects, 4 across, 3 rows.

## 探索场景

四张背景均参考 [街角旧铺](../public/early.png)，使用不透明横版画面。每次提示词由下方公共段落、一个空格和对应地点段落拼成。玩家、路线指示、物品和天气由游戏单独绘制。

Transform the reference game environment into an entirely different playable location for the same game. Keep the same detailed Chinese hand-drawn 16-bit pixel-art RPG aesthetic, delicious amber highlights, rich deep indigo shadows, highly readable clusters of pixels, crisp dark outlines and greenery. One WIDE LANDSCAPE 16:9 fullscreen 2.5D background, elevated top down 3/4 oblique view looking DOWN on a very large open flat ground. One continuous place fills the image edge to edge, no cutaway walls or black borders. ESSENTIAL for navigation: keep the entire middle open and empty. Everything from 15% to 85% across and 35% to 80% down must be walkable level ground with nice textured paving, slight cracks, a few tiny fallen leaves and evocative light and shadows only. Compose all props, structures, beautiful elaborate details around top third, bottom edge and far sides of canvas, never obstruct the large open level ground. Keep very high detail. No characters, no animals, no floating props, no icons, no border, no text, no letters, signage, numbers, watermark or UI. Replace the entire shop and its contents.

### [旧车站](../public/platform.png)

Scene: at the old railway station of a small Chinese riverside town at blue hour after rain. A moss-covered faded turquoise train with warmly illuminated windows stands beside the top edge of the huge stone platform courtyard. A beautiful station clock under an elaborate curving ornate iron canopy, overgrown wisteria with violet flowers, distant town lights, a few antique luggage trolleys, benches and tall warm gas lanterns at the perimeter. Gold window reflections and small puddles on the wide open rain-darkened blue slate ground, glistening white platform safety stripe near tracks at the far upper edge. Open, peaceful, wistful, magical.

### [屋顶菜园](../public/terrace.png)

Scene: a community vegetable garden high on the flat roof of a Chinese apartment building at golden hour. Unobstructed, wide open central terracotta tiled roof courtyard with flecks of petals, subtle leaf shadows, sunlight. Far edges are lush with tomato vines on bamboo trellises in raised beds, a little green glass greenhouse on top left, potted sunflowers, bright orange pumpkins, pots of herbs, swooping string lights with tiny amber bulbs. At the far top a glimpse over the parapet to orange sky and beautiful hazy stacked rooftops and distant mountains, windmill and swallows. Fresh bright spring greens, warm afternoon light, peaceful and thriving.

### [水塔](../public/cistern.png)

Scene: a beautiful old turquoise elevated cylindrical steel water tower on weathered red brick and iron supports in a Chinese riverside town, large and unmistakable on upper right, seen from above. Thick copper water pipes, big red valves, a spill of clear water into a turquoise canal on far left, an old pump house and ivy. Central courtyard is a huge flat unobstructed pale stone plaza. Pretty soft dappled sunlight reflecting off water, little wet patches, tiny pale blue flowers. Waterway and a hint of the town at the top, warm yellow lanterns and lush greenery framing the edges. Late summer blue and cyan palette, a magical sense of life returning.

### [修车厂](../public/garage.png)

Scene: the wide open forecourt of a cozy vintage automotive repair shop in a small Chinese town at twilight. Open garage bays in top third, faded red corrugated roof with ivy and amber lamps. A faded mint green old 1960s Chinese micro delivery truck with rounded headlights being restored under the roof at top left. Behind are pegboards of wrenches, tool chests and an orange industrial hoist. Stacks of tires, oil cans, weeds and a striped awning around the outermost edges. Central flat wide open area of warm gray cracked concrete with subtle faded painted parking stripes, faint tire marks and golden pools of lamplight. Faded vermilion and rusted teal. A quiet hopeful place.
