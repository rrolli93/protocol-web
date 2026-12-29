import Link from 'next/link'

export default function Wordmark({
  href = '/',
  cinema = false,
}: {
  href?: string
  cinema?: boolean
}) {
  return (
    <Link href={href} className={cinema ? 'dare-wordmark dare-wordmark-cinema' : 'dare-wordmark'} aria-label="Dare home">
      DARE<span className="dare-wordmark-pin" aria-hidden />
    </Link>
  )
}
