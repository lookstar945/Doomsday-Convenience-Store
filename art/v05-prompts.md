# 雪夜专列美术制作记录

本轮使用内置 ImageGen 的参考图编辑模式。读取原有的 [灯火街封面](../public/title.png) 作为编辑对象，生成独立的 [雪夜站台图](../public/express.png)。保留原图，未使用外部 API。新图用于 0.5 标题、专列调度台和战报。飘雪由 Phaser 在运行时绘制，站点间的连线由游戏根据实际可行路线生成。

## 完整提示词

```text
Use case: style-transfer
Asset type: illustrated full-bleed 16:9 landscape game background for the winter train chapter of a Chinese cozy survival shop game.
Input image 1: edit target, the original title illustration. Keep its crisp fine-grained hand-placed pixel aesthetic with deep ink outlines, warm orange lights against indigo blue, and the recognizable old shopkeeper and orange cat. Transform the street into a snow-covered old rural Chinese railway platform in the evening.
Primary request: a lovingly detailed, memorable winter homecoming, with a large old bottle-green passenger train entering the snowy station, nostalgic rounded locomotive front with two cream horizontal stripes, round lit yellow headlight, small red buffer beam, snow on roof, many golden coach windows receding to left across a high stone viaduct. Hero locomotive front at 60% of width, 47% height, three-quarter view facing the viewer and slightly right. On the far right the same friendly older shopkeeper in teal coat now in red scarf stands next to his original ginger tabby, seen from behind watching the train approach, waving a small brass lantern, surrounded by parcels and a snow-capped wooden station canopy with two red lanterns. In the distance, the moon over snowy mountain silhouettes, scattered village lights reflected in an icy river, overhead wires. Raised clouds of snow, visible soft steam, subtle sparse pixel snowflakes, warm reflections in snow. Cosy and hopeful. Capture everything important in the middle horizontal band so this also crops handsomely to a wide banner. Left third is darker and atmospheric.
Constraints: high quality original game pixel art, full bleed to every edge, wide 16:9. No writing anywhere, no signs, no letters, no numbers or logos even on the locomotive, no labels, no UI, no borders, no graphic overlays.
```
