/**
 * Turns timed words into WebVTT captions and a readable transcript: what Amazon
 * Transcribe produces, for speech recognisers that only give word times.
 */

export type TimedWord = { word: string; start: number; end: number }

const maxCueSeconds = 6
const maxCueChars = 64
const pauseSeconds = 0.8

function timestamp(seconds: number) {
  const ms = Math.max(0, Math.round(seconds * 1000))
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = Math.floor((ms % 60_000) / 1000)
  const pad = (n: number, width = 2) => String(n).padStart(width, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms % 1000, 3)}`
}

/** Words grouped into caption cues: a new cue at a sentence end, a pause, or when one gets long. */
export function captionCues(words: TimedWord[]) {
  const cues: { start: number; end: number; text: string }[] = []
  let current: TimedWord[] = []
  const flush = () => {
    if (current.length === 0) return
    cues.push({
      start: current[0].start,
      end: current[current.length - 1].end,
      text: current.map((word) => word.word).join(' '),
    })
    current = []
  }
  for (const word of words) {
    const previous = current[current.length - 1]
    if (previous) {
      const text = current.map((w) => w.word).join(' ')
      const tooLong =
        word.end - current[0].start > maxCueSeconds ||
        text.length + 1 + word.word.length > maxCueChars
      const paused = word.start - previous.end > pauseSeconds
      if (tooLong || paused) flush()
    }
    current.push(word)
    if (/[.!?]["”’)]?$/.test(word.word) && current.length > 3) flush()
  }
  flush()
  return cues
}

export function toVtt(words: TimedWord[]) {
  const cues = captionCues(words)
  return [
    'WEBVTT',
    '',
    ...cues.flatMap((cue, index) => [
      String(index + 1),
      `${timestamp(cue.start)} --> ${timestamp(cue.end)}`,
      cue.text,
      '',
    ]),
  ].join('\n')
}

/** A transcript split into paragraphs of a few sentences each. */
export function paragraphs(text: string, sentencesPer = 3) {
  const sentences =
    text
      .match(/[^.!?]+[.!?]+["”’)]?\s*|[^.!?]+$/g)
      ?.map((s) => s.trim())
      .filter(Boolean) ?? []
  const result: string[] = []
  for (let i = 0; i < sentences.length; i += sentencesPer)
    result.push(sentences.slice(i, i + sentencesPer).join(' '))
  return result
}
