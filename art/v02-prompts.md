# 《末日小卖部》0.2 美术制作记录

使用内置 ImageGen 生成美术目标图与参考图变体，角色、物件和图标采用透明背景。下列英文提示词按最终画面与图集排列整理，便于复现风格，不是逐字调用日志。模型版本没有可核实的标识。游戏内的帧切换、位置、库存、天气、时钟、照明与交互均由运行时代码控制。

## [目标画面](goal.png)

参考 [原版店内背景](../public/shop.png) 生成一张风格参考图，游戏内不加载这张图。

> Create a finished gameplay art target for an original Chinese neighborhood grocery rebuilding game. Retain the exact 16 by 9 isometric shop composition of the reference, cutaway walls, warm checkered floor, cool ruined street and honey-colored lamplight. Add expressive East Asian pixel-art adults about three heads tall, a bearded owner in a teal shirt and brown apron, a neighbor shopping, an orange tabby with white paws, a small wooden grocery display, a rain barrel and a planter. Ground the characters with small contact shadows. Crisp clusters of square pixels, warm amber highlights, rich plum contours, a cream order bubble with a tin can and a dark wooden toolbar with brass trim. Keep people and the walking aisle clearly readable.

## 角色图集

角色使用相同的六列三行规范。员工参考目标图，其余角色沿用员工图集的画法与比例。

> Make one transparent RGBA game sprite sheet. Arrange exactly three rows of six separate full-body sprites in equal cells, with safe padding. One original adult character per row, same face, outfit, palette and scale across all six cells. A warm East Asian pixel-art shop diorama, viewed slightly from above. About 2.5 to 3 heads tall, expressive eyes, defined plum-brown outlines, golden rim light, crisp pixel clusters. From left to right show a relaxed three-quarter front stance facing right, front walk stride A and B, three-quarter rear walk stride A and B, then holding out a small parcel. Keep boot soles aligned. No scenery, floor, cast shadows, text, borders or grid lines.

| 图集 | 追加的角色描述，按行排列 |
| --- | --- |
| [staff.png](../public/staff.png) | Bearded shopkeeper in a teal work shirt and brown apron. Clerk Xiaoyu in a yellow blouse with a dark ponytail. Guide Lao Lin with a rugged hiking backpack and goggles. |
| [neighbors.png](../public/neighbors.png) | Elderly watch repairer with round spectacles and pocket watches. Young courier with a delivery bag. Gardener in green overalls with a flowered straw hat. |
| [locals.png](../public/locals.png) | Sturdy moustached carpenter with a leather apron. Electrician in practical work clothes. Woman truck driver in a road jacket. |
| [friends.png](../public/friends.png) | Friendly neighborhood auntie. Young postal worker with a mail satchel. Bespectacled accountant in purple with a scarf. |

## [橘猫](../public/orange.png)

> Match the characters' pixel-art scale, warm light and dark contours. One fluffy orange striped tabby with a cream chest and white paws, consistent markings throughout, on a fully transparent 4 column by 3 row sprite sheet. First row shows four distinct right-facing walking phases. Second row shows sitting, grooming, stretching and curling up to sleep. Third row shows four rear walking poses headed diagonally away. Keep the entire tail and all paws inside each separate cell. No text or baked shadows.

## [设施和商品](../public/objects.png)

> Make a transparent game prop atlas with four columns and three rows, no borders, labels, backgrounds or floor shadows. Match the warm, hand-finished isometric pixel-art shop and keep each object separated. Row one contains a wooden rain barrel with pipe, vegetable planter, salvage workbench, neon star sign. Row two contains a lit neighborhood beacon tower, empty low wooden display table, vintage glass door refrigerator, fruit stand. Row three contains a red tomato food tin, blue water bottle, iron gear with brass bolt, and a carton of parcels.

## [界面图标](../public/items.png)

> Four by four transparent pixel-art icon atlas, generous separation, equal cell sizes, bold legible silhouettes, warm copper outlines, amber highlights, no text, buttons or frames. In reading order, a cash register, supply crate, folded map, hammer, two friends, ledger, crescent moon, sealed letter, coin, heart, star, sun, raincloud, lantern, gear and orange cat.

## 店面变体

两张背景沿用 [原店](../public/shop.png) 的摄像机与构图。第二、四阶段在运行时增加冰柜与果蔬摊。

> Edit this same shop backdrop. Lock the frame, 16 by 9 camera, diamond floor, entrance, street, clock, register, workbench and window locations. Preserve the original perspective, pixel scale, amber shop lights and indigo street shadows. Keep the whole central floor free for playable characters. No people, pets, floating labels or interface.

- [early.png](../public/early.png) 使用开局变体。Newly reopened, worn floor and old plaster, patched window, almost bare shelves, a few humble remaining supplies and signs of repair. Keep the room warm and welcoming.
- [market.png](../public/market.png) 使用繁荣变体。A thriving restored neighborhood market at festival time. Polished tiles, carved wood and brass, red Chinese lanterns, flowers, abundant colorful groceries and warm string lights framing the street. Keep all aisles clear.

## 接入方式

原图保存在 [public](../public) 下。`node art/measure.mjs` 读取透明边界并生成 `src/frames.json`。更换图集后应检查分格位置、脚底基准和留白。`src/art.ts` 管理帧与头像，`src/world.ts` 驱动行走、转向、搬货和猫的动作，`src/decor.ts` 管理灯光、道具、货架陈列及天气细节。左右转向使用同一组动作的镜像。
