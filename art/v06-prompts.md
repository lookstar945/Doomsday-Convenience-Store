# 灯火工坊美术制作记录

这两张 PNG 用本次会话的内置 ImageGen 参考图编辑模式制作。工具没有返回底层模型的版本名。两张原稿都保留在原路径，旧版的商店、美术和单机文件继续可用。

## 工坊封面

以[原版标题场景](../public/title.png)为编辑对象，保存为 [public/workshop.png](../public/workshop.png)。游戏使用同一张图作主菜单背景和工坊页眉。页眉按屏幕尺寸调整取景。

```text
Use case: precise-object-edit
Asset type: title scene background for the original pixel shop management game, 16:9 landscape with NO menus.
Input image 1: the current title background, edit target. Preserve this exact place, street, small Chinese shop, view, dark left side, camera, lettering, shopkeeper, cat, moon and palette. Make the shop into a cozy little street-side workshop at a golden early evening, pools of warm amber light against muted deep indigo inky shadows. Keep its exact red sign with the legible Chinese text “末日小卖部” unchanged, cream and red striped awning, ivy and lovely windows glowing. At lower right, shift the shopkeeper forward toward us, in his teal shirt with a blue denim apron, smiling and stirring a copper pot of rich red tomato stew with a wooden spoon on a lovingly crafted rustic outdoor wooden stall. A little curl of steam floats up. Show a glowing brass camping lantern, triangular sandwich on a plate, and two new beeswax candles by the pot. Ginger cat sits watching at one end of the counter. A string of tiny gold bulbs along the awning. Charming, intimate, inviting. Intricate hand-placed sharp small pixels, jewel like highlight clusters, deep contrast, same detailed high-quality retro pixel art as original, no brush strokes.
Preserve the framing: shop and characters are confined to the right 60% of image. The left 40% remains dark and low contrast like the reference to leave room for the game title UI over the scene. Full bleed. No extra text, no watermark, no typography except the existing shop sign.
```

## 透明图集

以[原有商品图集](../public/stock.png)为编辑对象，保存为 [public/wares.png](../public/wares.png)。从左至右、从上至下依次为番茄浓汤、手摇提灯、烤三明治、旅行皂盒、热咖啡、蜂蜡烛、茶点礼盒、暮色相框、钱袋、围裙、菜篮和工坊。`art/measure.mjs` 测量透明区域内的物件边界，生成 `src/frames.json` 供 CSS 和 Phaser 取用。没有改写原图。

```text
Use case: precise-object-edit
Asset type: a transparent sprite sheet of 12 individual inventory icons for an original cozy Chinese pixel shop management game.
Input image 1: the current inventory sprite sheet, edit target. Keep the exact four equal columns by three equal rows layout, location centers, transparent background, dark chestnut outlines, slight three-quarter view, jewel-like warm highlights and finely pixelled hand-painted retro illustration style. Replace every object according to the list. No original items left.
Composition: landscape canvas aspect 4:3, four columns and three rows. Center ONE isolated complete icon in each cell. Row centers 16.67%, 50%, 83.33% of image height. Column centers 12.5%, 37.5%, 62.5%, 87.5% of image width. Leave generous clear space on all sides within every cell, each icon occupies at most 75% of its own cell width and height. Clean silhouette easy to read at 48px.
Top row, left to right: 1. blue enamel bowl of bright red tomato stew with green parsley and a small curl of steam, 2. dark teal brass hand-crank lantern with glowing amber glass, 3. toasted triangular layered sandwich with lettuce and pink ham, 4. open mint green rectangular tin travel case containing a pink rose soap bar.
Middle row: 5. tall takeaway paper cup of hot coffee with white lid and brown paper sleeve, 6. burning honeycomb rolled beeswax pillar candle with warm golden flame and red ribbon, 7. open dark jade tea gift box containing green tea leaves and two round biscuits, 8. little square walnut picture frame displaying a sunset mountain landscape photo.
Bottom row: 9. merchant's red drawstring coin purse spilling a few gold coins, 10. artisan's folded blue denim apron with a wooden spoon and wrench in the pocket, 11. neighborly woven basket of bread and fresh vegetables with a red heart-shaped tag, 12. a tiny miniature tabletop workshop stall with a red and cream canopy, wooden counter and a hanging glowing lantern.
Constraints: perfectly even grid spacing, no overlaps, no borders or grid lines, no text, no letters, no numbers, no floor shadow, no texture behind the objects. All surrounding pixels fully transparent.
```
