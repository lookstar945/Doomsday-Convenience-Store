let audio: AudioContext | undefined
let output: GainNode | undefined
export let muted = false
try {
  muted = localStorage.getItem('shop-mute') === 'yes'
} catch {}
const seq = [
  0, 7, 12, 14, 16, 14, 12, 7, -3, 4, 9, 12, 16, 12, 9, 4, -5, 2, 7, 9, 11, 14, 9, 7, -7, 0, 4, 7, 9, 7, 4,
  0,
]
let beat = 0
function note(step: number, len: number, vol: number, delay = 0, kind: OscillatorType = 'sine') {
  if (!audio || muted || document.hidden) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay
  o.type = kind
  o.frequency.value = 220 * 2 ** (step / 12)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(output!)
  o.start(t)
  o.stop(t + len)
}
export function enable() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext()
    const master = audio.createGain()
    output = master
    master.connect(audio.destination)
    const update = () =>
      master.gain.setTargetAtTime(muted || document.hidden ? 0 : 1, audio!.currentTime, 0.025)
    document.addEventListener('visibilitychange', update)
    update()
    setInterval(() => {
      if (beat % 8 === 0) note(seq[beat] - 12, 3, 0.04)
      note(seq[beat], 1.65, 0.025)
      beat = (beat + 1) % seq.length
    }, 560)
  }
  if (audio?.state === 'suspended') void audio.resume()
}
export function mute() {
  muted = !muted
  if (audio && output) output.gain.setTargetAtTime(muted ? 0 : 1, audio.currentTime, 0.025)
  try {
    localStorage.setItem('shop-mute', muted ? 'yes' : 'no')
  } catch {}
}
let radioUntil = 0
export function play(type = 'click') {
  if (['publish', 'chapterPath', 'charm', 'findRare'].includes(type)) {
    const tune =
      type === 'publish'
        ? [0, 7, 14, 16, 19, 21, 28, 26, 24]
        : type === 'charm'
          ? [16, 21, 28]
          : [7, 12, 14, 19]
    tune.forEach((pitch, k) => {
      note(pitch, 0.62, 0.047, k * 0.107, 'triangle')
      note(pitch + 12, 0.46, 0.012, k * 0.107 + 0.024)
    })
  } else if (type === 'contribute' || type === 'dispatchAid') {
    note(0, 0.27, 0.05, 0, 'triangle')
    note(7, 0.34, 0.042, 0.085)
    note(16, 0.56, 0.046, 0.17)
  } else if (['openFete', 'cashFete', 'talent', 'extend', 'relight'].includes(type)) {
    const sequence = type === 'cashFete' ? [12, 19, 21, 24, 28, 31, 36] : [7, 12, 16, 19, 24]
    sequence.forEach((p, i) => note(p, 0.43, 0.043, i * 0.084, 'triangle'))
  } else if (type === 'mix' || type === 'mismatch')
    note(type === 'mix' ? 21 : 0, 0.16, 0.039, 0, 'triangle')
  else if (type === 'completeOrder') {
    note(19, 0.21, 0.05)
    note(26, 0.29, 0.04, 0.08)
  } else if (type === 'compete' || type === 'guildAid' || type === 'future') {
    const melody =
      type === 'guildAid' ? [7, 14, 16, 19] : type === 'future' ? [12, 16, 19, 21, 24, 31] : [12, 19, 24]
    melody.forEach((n, i) => note(n, 0.52, 0.047, i * 0.095, 'triangle'))
  } else if (type === 'radio') {
    if (!audio || muted || document.hidden || audio.currentTime < radioUntil) return
    radioUntil = audio.currentTime + 4.3
    // The ferry, hillside and summit share a rising three-note station call.
    const melody = [7, 12, 16, 19, 16, 12, 14, 16, 7, 12, 16, 21, 19, 14, 12]
    melody.forEach((pitch, i) => {
      const at = 0.22 + i * 0.24 + (i >= 8 ? 0.18 : 0)
      note(pitch, 0.67, 0.052, at, 'triangle')
      note(pitch + 12, 0.34, 0.01, at + 0.105)
      if (i % 4 === 0) note(pitch - 12, 1.14, 0.031, at)
    })
  } else if (['signal', 'lightRoad', 'journey', 'respondRoad'].includes(type)) {
    const tune =
      type === 'signal' ? [12, 16, 19, 24, 28, 31] : type === 'journey' ? [12, 19, 21, 24] : [16, 19, 28]
    tune.forEach((n, i) => note(n, 0.78, 0.045, i * 0.115, 'triangle'))
  } else if (type === 'craft') {
    note(10, 0.14, 0.045, 0, 'triangle')
    note(17, 0.18, 0.046, 0.08, 'triangle')
    note(22, 0.38, 0.04, 0.17)
  } else if (type === 'deliver' || type === 'bench') {
    ;[12, 16, 19, 24, 28].forEach((n, i) => note(n, 0.55, 0.05, i * 0.082))
  } else if (type === 'deal' || type === 'retail') {
    note(23, 0.3, 0.08)
    note(28, 0.45, 0.06, 0.08)
  } else if (type === 'night' || type === 'build') {
    ;[0, 7, 12, 16, 19].forEach((v, i) => note(v, 1, 0.055, i * 0.11))
  } else if (type === 'ride') {
    for (const delay of [0, 0.32]) {
      note(14, 0.42, 0.055, delay, 'triangle')
      note(21, 0.45, 0.035, delay)
    }
    note(26, 0.6, 0.03, 0.46)
  } else if (type === 'collect') {
    note(19, 0.23, 0.049, 0, 'triangle')
    note(26, 0.28, 0.055, 0.078)
  } else if (type === 'furnish' || type === 'relief' || type === 'forage') {
    ;[5, 12, 17, 21].forEach((n, i) => note(n, 0.48, 0.052, i * 0.069))
  } else if (type === 'trip') {
    note(5, 0.2, 0.05)
    note(9, 0.5, 0.05, 0.14)
  } else if (type === 'cat') {
    note(16, 0.28, 0.036, 0, 'triangle')
    note(21, 0.32, 0.035, 0.1, 'triangle')
  } else note(9, 0.09, 0.026, 0, 'triangle')
}
