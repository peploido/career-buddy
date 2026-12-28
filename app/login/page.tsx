import "../workspace.css";
import Logo from "@/components/Logo";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="login">
      <form method="post" action="/api/auth">
        <h1><Logo /> Career Buddy</h1>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && <p role="alert">{error === "unset" ? "No password is configured yet. Add APP_PASSWORD in Vercel and redeploy." : "That password is not right."}</p>}
        <button className="btn primary">Sign in</button>
        <a href="/">Back to the demo</a>
      </form>
    </main>
  );
}
