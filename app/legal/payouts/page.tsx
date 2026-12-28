import Link from 'next/link'
import Wordmark from '@/app/components/Wordmark'

export const metadata = { title: 'How payouts work (draft) · Dare' }

export default function PayoutsPage() {
  return (
    <main className="dare-page px-5 py-10">
      <article className="max-w-2xl mx-auto">
        <Wordmark />
        <p className="dare-legal-note mt-6 mb-4">
          Draft, pending Swiss legal review. Live Stripe keys are refused until that review and Stripe sign-off.
        </p>
        <h1 className="dare-page-h1 mb-4">How payouts work</h1>
        <p className="mb-3 dare-muted">The doer never puts money in. A funder pays a bounty between CHF 20 and CHF 100. Several funders can add to the same dare, up to that cap.</p>
        <p className="mb-3 dare-muted">The funder sees the fee breakdown before paying. A miss refunds the funder, unless they chose charity. Charity payment itself is not sent automatically yet.</p>
        <p className="mb-3 dare-muted">Done: after verified proof and any dispute window, Dare transfers the doer’s amount to their Stripe Connect account when paid mode is enabled.</p>
        <p className="mb-6 dare-muted">Solo pledges are different. Success returns the person’s own money. A miss is marked for charity. Nothing is paid to the user.</p>
        <Link href="/" className="dare-link">Back</Link>
      </article>
    </main>
  )
}
