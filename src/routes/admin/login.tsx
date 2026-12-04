import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import logo from "@/assets/zombie-houses-logo.png";

const searchSchema = z.object({ redirect: fallback(z.string(), "/admin").default("/admin") });

export const Route = createFileRoute("/admin/login")({
  validateSearch: zodValidator(searchSchema),
  ssr: false,
  head: () => ({
    meta: [
      { title: "Back Office Sign In | Zombie Houses" },
      { name: "description", content: "Sign in to the Zombie Houses back office." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Back Office Sign In | Zombie Houses" },
      { property: "og:description", content: "Zombie Houses team access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminLogin,
});

function safeRedirect(value: string): string {
  return (value === "/admin" || value.startsWith("/admin/")) && !value.startsWith("//") ? value : "/admin";
}

function AdminLogin() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    await navigate({ to: safeRedirect(redirect), replace: true });
  }

  async function requestAccess(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/admin/login` },
    });
    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    setMessage("Check your email to confirm your account. New accounts have no admin role until the owner grants access.");
  }

  async function forgotPassword() {
    if (!email) {
      setError("Enter your email first, then choose Forgot password.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setLoading(false);
    if (resetError) setError(resetError.message);
    else setMessage("Check your email for a password reset link.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-off px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-black/5 bg-card p-6 shadow-sm sm:p-8">
        <img src={logo} alt="Zombie Houses" className="mx-auto h-20 w-auto object-contain" />
        <div className="mb-6 mt-4 text-center">
          <h1 className="text-2xl font-bold">Back Office Sign In</h1>
          <p className="mt-1 text-sm text-muted-foreground">Secure access for the Zombie Houses team</p>
        </div>
        <Tabs defaultValue="sign-in">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="sign-in">Sign in</TabsTrigger>
            <TabsTrigger value="request">Request access</TabsTrigger>
          </TabsList>
          <TabsContent value="sign-in">
            <form onSubmit={(event) => void signIn(event)} className="mt-6 space-y-4">
              <AuthFields email={email} password={password} setEmail={setEmail} setPassword={setPassword} />
              <StatusMessage message={message} error={error} />
              <Button type="submit" className="w-full bg-red text-primary-foreground hover:bg-red/90" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}Sign in
              </Button>
              <Button type="button" variant="link" className="w-full text-xs" onClick={() => void forgotPassword()} disabled={loading}>Forgot password?</Button>
            </form>
          </TabsContent>
          <TabsContent value="request">
            <form onSubmit={(event) => void requestAccess(event)} className="mt-6 space-y-4">
              <AuthFields email={email} password={password} setEmail={setEmail} setPassword={setPassword} />
              <StatusMessage message={message} error={error} />
              <Button type="submit" className="w-full bg-red text-primary-foreground hover:bg-red/90" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}Request access
              </Button>
              <p className="text-center text-xs leading-5 text-muted-foreground">Email confirmation is required. New accounts have no admin role.</p>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function AuthFields({ email, password, setEmail, setPassword }: {
  email: string;
  password: string;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
}) {
  return (
    <>
      <div className="space-y-2"><Label htmlFor="admin-email">Email</Label><Input id="admin-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
      <div className="space-y-2"><Label htmlFor="admin-password">Password</Label><Input id="admin-password" type="password" autoComplete="current-password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} /></div>
    </>
  );
}

function StatusMessage({ message, error }: { message: string; error: string }) {
  if (error) return <p role="alert" className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red">{error}</p>;
  if (message) return <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>;
  return null;
}
