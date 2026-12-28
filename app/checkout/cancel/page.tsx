import Link from 'next/link'
import Wordmark from '@/app/components/Wordmark'

export default function CancelPage() {
  return (
    <main className="dare-page px-5 py-10">
      <div className="dare-card text-center max-w-sm mx-auto p-6">
        <Wordmark />
        <h1 className="dare-page-h1 mt-6 mb-3">Checkout cancelled</h1>
        <p className="text-sm mb-6 dare-muted">No money moved.</p>
        <Link href="/dashboard" className="dare-btn px-4">Back to dares</Link>
      </div>
    </main>
  )
}
