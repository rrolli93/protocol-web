import Link from 'next/link'

export const metadata = { title: 'How payouts work (draft) · Dare' }

export default function PayoutsPage() {
  return (
    <main className="dare-page px-4 py-10">
      <article className="max-w-2xl mx-auto">
        <p className="text-xs mb-4 px-3 py-2 rounded-lg" style={{ color: '#ffb087', backgroundColor: 'rgba(255,140,66,0.12)' }}>
          Draft, pending Swiss legal review. Live Stripe keys are refused until that review and Stripe sign-off.
        </p>
        <h1 className="font-display text-3xl font-bold mb-4" style={{ color: '#ffffff' }}>How payouts work</h1>
        <p className="mb-3" style={{ color: '#c4bdd6' }}>The doer never puts money in. A funder pays a bounty between CHF 20 and CHF 100. Several funders can add to the same dare, up to that cap.</p>
        <p className="mb-3" style={{ color: '#c4bdd6' }}>The funder sees the fee breakdown before paying. A miss refunds the funder, unless they chose charity. Charity payment itself is not sent automatically yet.</p>
        <p className="mb-3" style={{ color: '#c4bdd6' }}>Done: after verified proof and any dispute window, Dare transfers the doer’s amount to their Stripe Connect account when paid mode is enabled.</p>
        <p className="mb-6" style={{ color: '#c4bdd6' }}>Solo pledges are different. Success returns the person’s own money. A miss is marked for charity. Nothing is paid to the user.</p>
        <Link href="/" style={{ color: '#d7d1ff' }}>Back</Link>
      </article>
    </main>
  )
}
