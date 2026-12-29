import { formatChf } from './money'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function shareText(input: { title: string; bountyCents: number; status: string }): { title: string; description: string } {
  const amount = input.bountyCents > 0 ? formatChf(input.bountyCents) : 'an open bounty'
  const result = input.status === 'paid_out'
    ? 'Done — the doer was paid.'
    : input.status === 'refunded'
      ? 'Missed — the funder was refunded.'
      : input.status === 'failed'
        ? 'Missed.'
        : 'In play.'
  return {
    title: `${input.title} · Dare`,
    description: `${result} A friend funds this dare. The doer never pays. Bounty ${amount}. Done pays the doer. Missed refunds the funder, or goes to charity if they chose that.`,
  }
}

export function renderShareCard(input: { title: string; result: string; amountLabel: string }): string {
  const title = escapeXml(input.title.slice(0, 80))
  const result = escapeXml(input.result.slice(0, 80))
  const amount = escapeXml(input.amountLabel.slice(0, 40))
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F6F5F0"/>
  <rect x="48" y="48" width="1104" height="534" fill="#FFFFFF" stroke="#111110" stroke-width="4"/>
  <text x="88" y="130" fill="#111110" font-family="Arial Narrow, sans-serif" font-size="42" font-weight="800">DARE</text>
  <rect x="196" y="112" width="12" height="12" fill="#FF3B1D"/>
  <rect x="860" y="96" width="240" height="40" fill="#FFE047"/>
  <text x="880" y="124" fill="#111110" font-family="sans-serif" font-size="20" font-weight="700">${result}</text>
  <text x="88" y="270" fill="#111110" font-family="Arial Narrow, sans-serif" font-size="58" font-weight="800">${title}</text>
  <text x="88" y="370" fill="#FF3B1D" font-family="Arial Narrow, sans-serif" font-size="64" font-weight="800">${amount}</text>
  <line x1="88" y1="470" x2="1112" y2="470" stroke="#DDD9CF" stroke-width="3" stroke-dasharray="10 10"/>
  <text x="88" y="530" fill="#5E5D57" font-family="sans-serif" font-size="24">The doer never pays.</text>
</svg>`
}
