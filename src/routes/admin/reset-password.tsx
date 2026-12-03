import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import logo from "@/assets/zombie-houses-logo.png";

export const Route = createFileRoute("/admin/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Reset Back Office Password | Zombie Houses" },
      { name: "description", content: "Set a new Zombie Houses back office password." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Reset Back Office Password | Zombie Houses" },
      { property: "og:description", content: "Set a new back office password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") setReady(true);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) { setError("Use at least 8 characters."); return; }
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) setError(updateError.message);
    else setSaved(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-off px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-black/5 bg-card p-8 shadow-sm">
        <img src={logo} alt="Zombie Houses" className="mx-auto h-20 w-auto object-contain" />
        <h1 className="mt-5 text-center text-2xl font-bold">Set a new password</h1>
        {saved ? (
          <div className="mt-6 text-center"><p className="text-sm text-emerald-700">Your password has been updated.</p><Button asChild className="mt-5 bg-red"><Link to="/admin/login" search={{ redirect: "/admin/leads" }}>Return to sign in</Link></Button></div>
        ) : !ready ? (
          <div className="mt-6 text-center"><p className="text-sm leading-6 text-muted-foreground">Open this page from the password recovery link in your email.</p><Button asChild variant="outline" className="mt-5"><Link to="/admin/login" search={{ redirect: "/admin/leads" }}>Back to sign in</Link></Button></div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
            <div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="confirm-password">Confirm new password</Label><Input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></div>
            {error && <p role="alert" className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red">{error}</p>}
            <Button type="submit" className="w-full bg-red" disabled={loading}>{loading && <Loader2 className="animate-spin" />}Update password</Button>
          </form>
        )}
      </div>
    </main>
  );
}
