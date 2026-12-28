import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function ogFonts() {
  const root = join(process.cwd(), 'app/fonts')
  const [display, body, bodyBold] = await Promise.all([
    readFile(join(root, 'BarlowCondensed-ExtraBold.ttf')),
    readFile(join(root, 'PlusJakartaSans-Regular.ttf')),
    readFile(join(root, 'PlusJakartaSans-Bold.ttf')),
  ])
  return [
    { name: 'Barlow Condensed', data: display, weight: 800 as const, style: 'normal' as const },
    { name: 'Plus Jakarta Sans', data: body, weight: 400 as const, style: 'normal' as const },
    { name: 'Plus Jakarta Sans', data: bodyBold, weight: 700 as const, style: 'normal' as const },
  ]
}

export const OG = {
  canvas: '#F6F5F0',
  surface: '#FFFFFF',
  ink: '#111110',
  muted: '#5E5D57',
  signal: '#FF3B1D',
  bib: '#FFE047',
  line: '#DDD9CF',
  live: '#B8220A',
  liveFill: '#FFF0EC',
  won: '#066639',
  wonFill: '#E6F8EF',
  missed: '#484750',
  missedFill: '#ECEAE4',
}
