import type { State } from './rules.ts'

// Keep calendar data independent of the episode, stock and journey implementations.
export const calendar = [
  {
    name: '春',
    title: '桃汛',
    local: 1,
    picks: [0, 2],
    weather: [0, 0, 1, 1, 3, 0, 1, 3],
    text: '花雨催新芽，屋顶菜园多收 1 份罐头。',
    color: '#ffbcb2',
  },
  {
    name: '夏',
    title: '长昼',
    local: 2,
    picks: [3, 5],
    weather: [0, 1, 2, 2, 2, 1, 0, 6],
    text: '酷暑来得勤，水塔多带 1 瓶净水。',
    color: '#90e4c9',
  },
  {
    name: '秋',
    title: '金风',
    local: 0,
    picks: [6, 7],
    weather: [0, 0, 1, 3, 6, 0, 3, 6],
    text: '车站开了秋市，旧车站多带 1 份物资。',
    color: '#ffd27d',
  },
  {
    name: '冬',
    title: '初雪',
    local: 3,
    picks: [1, 4],
    weather: [4, 7, 7, 4, 0, 7, 3, 4],
    text: '寒潮和雪天增多，修车厂多带 1 枚零件。',
    color: '#b9e4ff',
  },
]
export const quarter = (day: number) => Math.floor((day - 1) / 25) % 4
export const season = (day: number) => calendar[quarter(day)]
export const until = (day: number) => 25 - ((day - 1) % 25)
export const active = (s: State, day = s.day) => !!s.voyage && day >= s.voyage.start
export const premium = (s: State, i: number, day: number) =>
  active(s, day) && season(day).picks.includes(i) ? 3 : 0
export const boost = (s: State, i: number) => Number(active(s) && season(s.day).local === i)
export const weather = (s: State, roll: number) => season(s.day).weather[roll]
export const gifts = [
  {
    name: '夜渡灯船',
    cash: 48,
    ware: 1,
    n: 1,
    stamps: 1,
    perk: '远行路费每趟减 4 币',
    line: '第一班夜船载来一篮桃花。阿澜让你把最亮的一盏灯放在船头。',
  },
  {
    name: '茶山凉棚',
    cash: 240,
    ware: 3,
    n: 2,
    stamps: 2,
    perk: '远行的基础物资多 1 份',
    line: '山道上飘来薄荷水的凉气，采茶人把多余的收成捎给小店。',
  },
  {
    name: '黄昏邮车',
    cash: 640,
    ware: 6,
    n: 2,
    stamps: 3,
    perk: '远行的特产栏每次多带 1 件',
    line: '邮车装满了热乎乎的茶点盒。司机给每个包裹都贴上了一枚红枫叶。',
  },
  {
    name: '山顶信标',
    cash: 1200,
    ware: 5,
    n: 3,
    stamps: 4,
    perk: '暴雨冲击永久减少 1 点',
    line: '雪线以上亮起了金色的光，守夜人能提前给街坊送来暴雨消息。',
  },
]
export const built = (s: State, k: number) => !!((s.voyage?.lights ?? 0) & (1 << k))
