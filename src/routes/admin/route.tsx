import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Outlet, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { Kanban, LogOut, Menu, MessageSquare, Settings, Users, Wrench } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import logo from "@/assets/zombie-houses-logo.png";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Back Office | Zombie Houses" },
      { name: "description", content: "Zombie Houses internal back office." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Back Office | Zombie Houses" },
      { property: "og:description", content: "Zombie Houses internal back office." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/admin/login" || location.pathname === "/admin/reset-password") {
      return { adminUser: null, adminAccess: false };
    }
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      throw redirect({ to: "/admin/login", search: { redirect: location.href }, replace: true });
    }
    const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    return { adminUser: user, adminAccess: !roleError && Boolean(isAdmin) };
  },
  component: AdminRoute,
});

const NAV_ITEMS = [
  { to: "/admin/leads", label: "Leads", icon: Users },
  { to: "/admin/pipeline", label: "Pipeline", icon: Kanban },
  { to: "/admin/service-leads", label: "Service Leads", icon: Wrench },
  { to: "/admin/messages", label: "Messages", icon: MessageSquare },
  { to: "/admin/settings", label: "Settings", icon: Settings },
] as const;

function AdminRoute() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const isAuthPage = pathname === "/admin/login" || pathname === "/admin/reset-password";
  return (
    <>
      {isAuthPage ? <Outlet /> : <AdminGuard />}
      <Toaster />
    </>
  );
}

function AdminGuard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adminUser, adminAccess } = Route.useRouteContext();
  const user = adminUser as User | null;
  const state = user && adminAccess ? "admin" : "pending";

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        void navigate({ to: "/admin/login", search: { redirect: location.href }, replace: true });
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate, location.href]);

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/admin/login", search: { redirect: "/admin/leads" }, replace: true });
  }

  if (!user) {
    return <div className="flex min-h-screen items-center justify-center bg-off text-sm text-muted-foreground">Checking admin access…</div>;
  }

  if (state === "pending") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-off px-4">
        <div className="w-full max-w-md rounded-2xl border-black/5 bg-card p-8 text-center shadow-sm">
          <img src={logo} alt="Zombie Houses" className="mx-auto mb-6 h-16 w-auto object-contain" />
          <h1 className="text-2xl font-bold">Access pending</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Access pending — ask the owner to grant admin access.</p>
          <p className="mt-2 break-all text-xs text-muted-foreground">{user.email}</p>
          <Button variant="outline" className="mt-6" onClick={() => void signOut()}><LogOut /> Sign out</Button>
        </div>
      </main>
    );
  }

  return <AdminShell email={user.email ?? ""} onSignOut={() => void signOut()}><Outlet /></AdminShell>;
}

function AdminShell({ email, onSignOut, children }: { email: string; onSignOut: () => void; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-off">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-black/5 bg-card lg:flex">
        <AdminNavigation email={email} onSignOut={onSignOut} />
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/5 bg-card px-4 lg:hidden">
        <img src={logo} alt="Zombie Houses" className="h-10 w-auto object-contain" />
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open admin menu"><Menu /></Button></SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetHeader className="sr-only"><SheetTitle>Admin navigation</SheetTitle><SheetDescription>Back office navigation</SheetDescription></SheetHeader>
            <AdminNavigation email={email} onSignOut={onSignOut} onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>
      <main className="px-4 pb-10 pt-6 lg:ml-60 lg:px-6">{children}</main>
    </div>
  );
}

function AdminNavigation({ email, onSignOut, onNavigate }: { email: string; onSignOut: () => void; onNavigate?: () => void }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-black/5 px-5 py-5">
        <img src={logo} alt="Zombie Houses" className="h-14 w-auto object-contain" />
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Back Office</p>
      </div>
      <nav className="flex-1 space-y-1 p-3" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <button
            key={to}
            onClick={() => { onNavigate?.(); void navigate({ to }); }}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
              pathname === to ? "bg-red/10 text-red" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </nav>
      <div className="border-t border-black/5 p-4">
        <p className="truncate text-xs text-muted-foreground" title={email}>{email}</p>
        <Button variant="ghost" size="sm" className="mt-2 w-full justify-start px-0" onClick={onSignOut}><LogOut /> Sign out</Button>
      </div>
    </div>
  );
}
