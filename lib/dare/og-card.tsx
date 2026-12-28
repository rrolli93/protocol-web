import { OG } from './og-fonts'

export function StoryShareCard({ title, result, amountLabel }: { title: string; result: string; amountLabel: string }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: OG.canvas, color: OG.ink, padding: '250px 72px', fontFamily: 'Plus Jakarta Sans' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
        <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontSize: 64, fontWeight: 800 }}>DARE</div>
        <div style={{ display: 'flex', width: 18, height: 18, background: OG.signal, marginBottom: 10 }} />
      </div>
      <div style={{ display: 'flex', marginTop: 48, background: OG.bib, color: OG.ink, fontSize: 28, fontWeight: 700, padding: '10px 16px' }}>{result}</div>
      <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontSize: 92, fontWeight: 800, lineHeight: 0.94, marginTop: 36, textTransform: 'uppercase' }}>{title}</div>
      <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontSize: 120, fontWeight: 800, color: OG.signal, marginTop: 28 }}>{amountLabel}</div>
      <div style={{ display: 'flex', marginTop: 'auto', fontSize: 32, color: OG.muted }}>The doer never pays.</div>
    </div>
  )
}

export function LandscapeShareCard({ title, result, amountLabel, kicker }: { title: string; result: string; amountLabel: string; kicker?: string }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', background: OG.canvas, color: OG.ink, padding: 48, fontFamily: 'Plus Jakarta Sans' }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: OG.surface, border: `4px solid ${OG.ink}`, padding: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontSize: 42, fontWeight: 800 }}>DARE</div>
            <div style={{ display: 'flex', width: 12, height: 12, background: OG.signal, marginBottom: 8 }} />
          </div>
          <div style={{ display: 'flex', background: OG.bib, padding: '8px 12px', fontSize: 22, fontWeight: 700 }}>{kicker ?? result}</div>
        </div>
        <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontSize: 64, fontWeight: 800, lineHeight: 0.94, marginTop: 28, textTransform: 'uppercase' }}>{title}</div>
        <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontSize: 72, fontWeight: 800, color: OG.signal, marginTop: 18 }}>{amountLabel}</div>
        <div style={{ display: 'flex', marginTop: 'auto', borderTop: `3px dashed ${OG.line}`, paddingTop: 18, fontSize: 24, color: OG.muted }}>The doer never pays.</div>
      </div>
    </div>
  )
}
