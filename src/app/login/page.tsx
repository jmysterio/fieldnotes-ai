import { input, primary } from "@/app/ui";

const MESSAGES: Record<string, string> = {
  invalid: "That is not the password.",
  locked: "Too many tries. Wait 5 minutes and try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error && Object.hasOwn(MESSAGES, error) ? MESSAGES[error] : undefined;
  return (
    <>
      <header className="bg-band text-white">
        <div className="mx-auto flex max-w-7xl items-end px-5 pt-10 pb-5 sm:px-10 lg:min-h-[120px]">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">XR Fieldbook</h1>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-10 sm:px-10">
        <form method="post" action="/api/login" className="flex w-full max-w-sm flex-col gap-4 border border-rule bg-white p-6">
          <h2 className="text-lg font-extrabold">Sign in</h2>
          <label htmlFor="password" className="text-sm font-semibold">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className={input}
          />
          {message && <p role="alert" className="border-2 border-band p-3 font-semibold">{message}</p>}
          <button type="submit" className={primary}>Sign in</button>
        </form>
      </main>
    </>
  );
}
