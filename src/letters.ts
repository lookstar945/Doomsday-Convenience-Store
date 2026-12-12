// The first eight letters retain their original prices and text. Shuffle all forty
// once per cycle. Chapter days do not consume a card.
import type { State } from './rules'
const resources = ['罐头', '净水', '零件', '钱币', '店况']
function letter(
  title: string,
  body: string,
  from: number,
  cost: number,
  to: number,
  gain: number,
  rep: number,
) {
  const hint =
    resources[from] +
    ' −' +
    cost +
    (gain ? '，' + resources[to] + ' +' + gain : '') +
    (rep ? '，口碑 +' + rep : '')
  return [title, body, hint, from, cost, to, gain, rep] as const
}
export const extraLetters = [
  letter('炉火重燃', '面包师苏酥借水和面，答应把第一炉面包换成店里能久放的口粮。', 1, 1, 0, 2, 1),
  letter('错过的车票', '岚姐攒下的废票根能换一盒零件，差一笔补票钱。', 3, 7, 2, 2, 1),
  letter('收音机里的名字', '圆圆想修一台旧收音机，今晚要替离散的家人念平安信。', 2, 1, 3, 0, 4),
  letter('河水涨了', '渔民老洪把船系在楼下，想用两只水桶换点干粮赶路。', 0, 1, 1, 2, 1),
  letter('课桌上的粉笔', '林老师在天台办起夜校，打算给新来的同学各备一瓶水。', 1, 2, 3, 14, 2),
  letter('漏风的帘子', '秦姨拆开自家旧棉衣替你补门帘，只收一份晚饭。', 0, 1, 4, 2, 1),
  letter('仅剩的一张底片', '摄影师阿树想拍下亮灯的橱窗，请你赞助最后一卷胶片。', 3, 6, 3, 0, 4),
  letter('夜班面摊', '罗师傅要给夜班工人煮面，送来一把找零的硬币买水。', 1, 2, 3, 18, 1),
  letter('断了一根弦', '阿弦要给路过的人唱一支歌。两个小螺丝就能把琴修好。', 2, 2, 3, 10, 3),
  letter('渡船靠岸', '摆渡人阿澜带来对岸的干粮，想给接班的人留件工具。', 2, 1, 0, 2, 1),
  letter('招牌褪色', '许伯正好路过，愿意给门头描一圈新金边。', 3, 9, 4, 2, 2),
  letter('会响的纸箱', '小孟的包裹里叮当作响，原来是要换路费的旧零件。', 3, 12, 2, 3, 0),
  letter('石阶下的泉眼', '陈姨在小巷后头找到了泉水，得先修好打水的木桶。', 2, 1, 1, 3, 0),
  letter('旧报纸包着的种子', '阿禾收到了外地寄来的种子，愿意拿去年的存粮换一点邮费。', 3, 10, 0, 3, 0),
  letter('落在站台的手提包', '失主赶了一夜路，愿意用包里的零件换两瓶水。', 1, 2, 2, 3, 2),
  letter('第三块木板', '鲁叔把旧长桌拆成三块，最后一块正好够补你的店门。', 2, 1, 4, 2, 1),
  letter('月台长椅', '候车的街坊越聚越多。大家凑了钱，托你代买修椅子的配件。', 2, 2, 3, 20, 1),
  letter('过期的挂历', '老周用旧挂历包了一把齿轮，想换一顿能吃饱的饭。', 0, 2, 2, 3, 1),
  letter('钉在墙上的地图', '阿宁找来一卷防水布，打算把街区地图挂在店门口。', 3, 5, 3, 0, 3),
  letter('暖手的茶杯', '河堤值守的人冻得直跺脚，等着一壶热水暖手。', 1, 1, 3, 8, 2),
  letter('满车空瓶', '严姐的货车拉回一车空瓶，给点油钱就能捎一趟水。', 3, 8, 1, 3, 0),
  letter('拐角那盏绿灯', '巷口的灯只剩一盏能亮，修好它就能让夜班的人早点回家。', 2, 2, 4, 1, 4),
  letter('刚出锅的果酱', '阿禾今天熬了一大锅果酱，缺一小把铁丝扎紧罐口。', 2, 1, 0, 3, 0),
  letter('小店的第一张海报', '林老师画了一张招贴，想把小卖部也画在旁边。需要你匀点颜料钱。', 3, 8, 3, 0, 5),
  letter('一碗长寿面', '楼上的老人今天过生日。大家想凑齐食材给他一个惊喜。', 0, 1, 1, 1, 3),
  letter('天井里的旧铁架', '货架倒了，几个邻居打算留下来帮你修好它。', 1, 1, 4, 2, 1),
  letter('石桥上的脚印', '巡桥人一路走到小卖部，想用报酬换些便携的干粮。', 0, 2, 3, 22, 0),
  letter('合唱排练', '小齐借来电唱机，合唱队想用一瓶水换你店里的点心。', 0, 1, 1, 1, 2),
  letter('借一段延长线', '旧车站给候车厅装了灯，只差一段延长线和几个接头。', 2, 1, 3, 11, 1),
  letter('船上的小卖铺', '阿澜的船今天也要开张，想先从你这儿匀一小批水。', 1, 3, 3, 26, 2),
  letter('背街的工具箱', '仓库里有个落灰的工具箱，主人愿意拿来换一瓶水。', 1, 1, 2, 2, 0),
  letter('屋檐下的晚饭', '街坊决定轮流做晚饭。今天轮到你出两罐食物，大家包下明天的水。', 0, 2, 1, 4, 1),
]
function shuffle(seed: number, cycle: number, size: number) {
  const cards = Array.from({ length: size }, (_, i) => i)
  let n = (seed ^ 0x93572a11 ^ Math.imul(cycle, 0x9e3779b9)) >>> 0
  for (let i = size - 1; i > 0; i--) {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    const j = n % (i + 1)
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}
export function drawIndex(s: State, size: number) {
  const count = s.street?.book?.draws ?? 0
  const cycle = Math.floor(count / size)
  const cards = shuffle(s.seed, cycle, size)
  // Keep the previous tail out of the first five letters. Swapping only within
  // the first 2 * gap leaves the tail unchanged, so resume needs no deck history.
  const gap = Math.min(5, Math.floor(size / 3))
  if (cycle && count % size < 2 * gap) {
    const recent = new Set(shuffle(s.seed, cycle - 1, size).slice(-gap))
    let j = gap
    for (let i = 0; i < gap; i++)
      if (recent.has(cards[i])) {
        while (recent.has(cards[j])) j++
        ;[cards[i], cards[j]] = [cards[j], cards[i]]
        j++
      }
  }
  return cards[count % size]
}
