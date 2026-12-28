import Link from 'next/link'

export const metadata = { title: 'Privacy (draft) · Dare' }

export default function PrivacyPage() {
  return (
    <main className="dare-page px-4 py-10">
      <article className="max-w-2xl mx-auto">
        <p className="text-xs mb-4 px-3 py-2 rounded-lg" style={{ color: '#ffb087', backgroundColor: 'rgba(255,140,66,0.12)' }}>
          Draft, pending Swiss legal review (revDSG / GDPR). Not a final privacy notice.
        </p>
        <h1 className="font-display text-3xl font-bold mb-4" style={{ color: '#ffffff' }}>Privacy</h1>
        <p className="mb-3" style={{ color: '#c4bdd6' }}>We store your account, date of birth when you create or accept a dare, dares you create or fund, and videos you submit as proof. Videos stay private to the doer, the creator, captured funders, and reviewers, unless the doer publishes a replay after verification.</p>
        <p className="mb-3" style={{ color: '#c4bdd6' }}>Proof videos are deleted after 90 days. You can ask for deletion of your account data. Waitlist emails are used only to contact you about early access.</p>
        <p className="mb-3" style={{ color: '#c4bdd6' }}>Paid video proofs are reviewed by a person. If a media checker is configured, a short clip may be sent to that provider. See the deploy notes for the Gemini option and its age limits.</p>
        <p className="mb-6" style={{ color: '#c4bdd6' }}>Payments are processed by Stripe. Dare does not store card numbers.</p>
        <Link href="/" style={{ color: '#d7d1ff' }}>Back</Link>
      </article>
    </main>
  )
}
