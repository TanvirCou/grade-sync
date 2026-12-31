import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        This page is not on the timetable
      </h1>
      <p className="mt-2 max-w-sm leading-relaxed text-muted">
        The link may be old, or the record may have been deleted.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Go to your dashboard
      </Link>
    </div>
  );
}
