import Link from 'next/link'
import Wordmark from '@/app/components/Wordmark'

export const metadata = { title: 'Privacy (draft) · Dare' }

export default function PrivacyPage() {
  return (
    <main className="dare-page px-5 py-10">
      <article className="max-w-2xl mx-auto">
        <Wordmark />
        <p className="dare-legal-note mt-6 mb-4">
          Draft, pending Swiss legal review (revDSG / GDPR). Not a final privacy notice.
        </p>
        <h1 className="dare-page-h1 mb-4">Privacy</h1>
        <p className="mb-3 dare-muted">We store your account, date of birth when you create or accept a dare, dares you create or fund, and videos you submit as proof. Videos stay private to the doer, the creator, captured funders, and reviewers, unless the doer publishes a replay after verification.</p>
        <p className="mb-3 dare-muted">Proof videos are deleted after 90 days. You can ask for deletion of your account data. Waitlist emails are used only to contact you about early access.</p>
        <p className="mb-3 dare-muted">Paid video proofs are reviewed by a person. If a media checker is configured, a short clip may be sent to that provider. See the deploy notes for the Gemini option and its age limits.</p>
        <p className="mb-6 dare-muted">Payments are processed by Stripe. Dare does not store card numbers.</p>
        <Link href="/" className="dare-link">Back</Link>
      </article>
    </main>
  )
}
