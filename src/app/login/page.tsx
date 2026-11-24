const MESSAGES: Record<string, string> = {
  invalid: "That password didn't match.",
  locked: "Too many tries. Wait 5 minutes and try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error && Object.hasOwn(MESSAGES, error) ? MESSAGES[error] : undefined;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">XR Fieldbook</h1>
      <form method="post" action="/api/login" className="flex flex-col gap-3">
        <label htmlFor="password" className="text-sm">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded border border-zinc-400 px-3 py-2 text-base"
        />
        {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
        <button type="submit" className="rounded bg-zinc-900 px-3 py-2 text-white">Sign in</button>
      </form>
    </main>
  );
}
