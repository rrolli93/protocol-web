import Link from 'next/link'

export default function CancelPage() {
  return (
    <main className="dare-page flex items-center justify-center px-4">
      <div className="dare-card text-center max-w-sm p-6">
        <h1 className="font-display text-3xl mb-3" style={{ color: '#fff' }}>Checkout cancelled</h1>
        <p className="text-sm mb-6" style={{ color: '#c4bdd6' }}>No money moved.</p>
        <Link href="/dashboard" className="dare-btn px-4 py-3 inline-block">Back to dares</Link>
      </div>
    </main>
  )
}
