import { FOODS } from '../data/foods'
import type { Food } from '../types'

const NUMBERS: Record<string, number> = {
  half: 0.5, setengah: 0.5, one: 1, a: 1, an: 1, satu: 1, two: 2, dua: 2,
  three: 3, tiga: 3, four: 4, empat: 4,
}
const FILLER = ['cup', 'cups', 'glass', 'glasses', 'plate', 'plates', 'piece', 'pieces', 'of',
  'cawan', 'gelas', 'pinggan', 'keping', 'biji', 'butir', 'piring', 'porsi']

/** Finds known foods in a sentence (English, Bahasa Melayu or Bahasa Indonesia). */
export function parseSpeech(text: string): { food: Food; portion: number }[] {
  let rest = ` ${text.toLowerCase().replace(/[^a-z0-9.]+/g, ' ')} `
  const aliases = FOODS.flatMap((food) => food.aliases.map((alias) => ({ food, alias })))
    .sort((a, b) => b.alias.length - a.alias.length) // longest first: "teh o kosong" before "telur"
  const found: { food: Food; portion: number; at: number }[] = []

  for (const { food, alias } of aliases) {
    const at = rest.indexOf(` ${alias} `)
    if (at < 0 || found.some((f) => f.food.id === food.id)) continue
    const before = rest.slice(0, at).trim().split(' ').filter((w) => w && !FILLER.includes(w))
    const word = before[before.length - 1] ?? ''
    const portion = NUMBERS[word] ?? (Number(word) > 0 && Number(word) <= 10 ? Number(word) : 1)
    found.push({ food, portion, at })
    // blank out the match but keep positions stable
    rest = rest.slice(0, at + 1) + '#'.repeat(alias.length) + rest.slice(at + 1 + alias.length)
  }
  return found.sort((a, b) => a.at - b.at).map(({ food, portion }) => ({ food, portion }))
}
