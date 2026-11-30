"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="h1 mt-2">This page couldn't load</h1>
      <p className="mt-3 text-ink-muted">Please try again in a moment. If it keeps happening, the site owner can open <code className="rounded bg-white px-1.5 py-0.5 text-sm">/api/health</code> to see the cause.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="btn-primary">Try again</button>
        <a href="/" className="btn-ghost">Go home</a>
      </div>
      {error.digest && <p className="mt-6 text-xs text-ink-muted">Reference: {error.digest}</p>}
    </main>
  );
}
