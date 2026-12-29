import Link from 'next/link'
import Wordmark from '@/app/components/Wordmark'

export const metadata = { title: 'Terms (draft) · Dare' }

export default function TermsPage() {
  return (
    <main className="dare-page px-5 py-10">
      <article className="max-w-2xl mx-auto">
        <Wordmark />
        <p className="dare-legal-note mt-6 mb-4">
          Draft, pending Swiss legal review. The Gespa question is unresolved. Do not treat this as final legal advice. Live card payments stay off until that review.
        </p>
        <h1 className="dare-page-h1 mb-4">Terms of use</h1>
        <p className="mb-3 dare-muted">Dare is for adults, 18 or older. A dare is a friend-funded bounty for a physical or skill challenge. The person who does the dare does not pay to take part.</p>
        <p className="mb-3 dare-muted">There is no shared pool, and nobody is paid for the doer missing the dare. A funder’s best outcome is the challenge they paid for, or their own money back, unless they chose to send a miss to charity.</p>
        <p className="mb-3 dare-muted">Dangerous, illegal, or sexual dares are not allowed. That includes stunts, substances, anything involving minors, and sexual content. Dare may cancel a dare and refund or mark funds for charity.</p>
        <p className="mb-3 dare-muted">You are responsible for your own safety. Video you upload is personal data. See the privacy draft for retention.</p>
        <p className="mb-6 dare-muted">The platform fee is shown before payment. It may be taken from the bounty or added on top. Card-network fees are not returned by Stripe when a charge is refunded.</p>
        <Link href="/" className="dare-link">Back</Link>
      </article>
    </main>
  )
}
