import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  createFileRoute,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import {
  Kanban,
  LogOut,
  Menu,
  Users,
  LayoutDashboard,
  PanelLeftClose,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import logo from "@/assets/zombie-houses-logo.png";
import { CrmProvider } from "@/components/admin/crm/CrmProvider";
import { CrmTopBar } from "@/components/admin/crm/CrmTopBar";
import { AddLeadDialog } from "@/components/admin/crm/AddLeadDialog";
import "@/components/admin/crm/crm.css";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Zombie Houses" },
      { name: "description", content: "Zombie Houses internal admin." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Zombie Houses" },
      { property: "og:description", content: "Zombie Houses internal admin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/admin/login" || location.pathname === "/admin/reset-password") {
      return { adminUser: null, adminAccess: false };
    }
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      throw redirect({ to: "/admin/login", search: { redirect: location.href }, replace: true });
    }
    const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });
    return { adminUser: user, adminAccess: !roleError && Boolean(isAdmin) };
  },
  component: AdminRoute,
});

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/leads", label: "Leads", icon: Users },
  { to: "/admin/pipeline", label: "Pipeline", icon: Kanban },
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
  const queryClient = useQueryClient();
  const location = useLocation();
  const { adminUser, adminAccess } = Route.useRouteContext();
  const user = adminUser as User | null;
  const state = user && adminAccess ? "admin" : "pending";

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        void navigate({ to: "/admin/login", search: { redirect: location.href }, replace: true });
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate, location.href]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/admin/login", search: { redirect: "/admin" }, replace: true });
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-admin text-sm text-muted-foreground">
        Checking admin access…
      </div>
    );
  }

  if (state === "pending") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-admin px-4">
        <div className="w-full max-w-md rounded-2xl border-black/5 bg-card p-8 text-center shadow-sm">
          <img src={logo} alt="Zombie Houses" className="mx-auto mb-6 h-16 w-auto object-contain" />
          <h1 className="text-2xl font-bold">Access pending</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Access pending — ask the owner to grant admin access.
          </p>
          <p className="mt-2 break-all text-xs text-muted-foreground">{user.email}</p>
          <Button variant="outline" className="mt-6" onClick={() => void signOut()}>
            <LogOut /> Sign out
          </Button>
        </div>
      </main>
    );
  }

  return (
    <CrmProvider userId={user.id}>
      <AdminShell email={user.email ?? ""} onSignOut={() => void signOut()}>
        <Outlet />
      </AdminShell>
    </CrmProvider>
  );
}

function AdminShell({
  email,
  onSignOut,
  children,
}: {
  email: string;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("zh-crm-sidebar") === "collapsed");
  }, []);
  function toggle() {
    setCollapsed((value) => {
      localStorage.setItem("zh-crm-sidebar", value ? "expanded" : "collapsed");
      return !value;
    });
  }
  const menu = (
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open Admin Menu" className="lg:hidden">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 border-admin-sidebar-border bg-admin-sidebar p-0 text-admin-sidebar-foreground">
        <SheetHeader className="sr-only">
          <SheetTitle>Admin Navigation</SheetTitle>
          <SheetDescription>Admin Navigation</SheetDescription>
        </SheetHeader>
        <AdminNavigation onNavigate={() => setMenuOpen(false)} collapsed={false} />
      </SheetContent>
    </Sheet>
  );
  return (
    <div className="crm-office min-h-screen bg-admin">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col overflow-visible border-r border-admin-sidebar-border bg-admin-sidebar text-admin-sidebar-foreground lg:flex",
          collapsed ? "w-20" : "w-60",
        )}
      >
        <AdminNavigation collapsed={collapsed} onExpand={toggle} />
        {!collapsed && <Button
          variant="ghost"
          size="icon"
          className="absolute -right-px top-10 z-50 h-7 w-7 -translate-y-1/2 translate-x-1/2 border border-neutral-300 bg-card p-0 text-neutral-600 shadow-sm hover:bg-admin hover:text-neutral-900"
          data-sidebar-toggle
          aria-label="Collapse Sidebar"
          onClick={toggle}
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </Button>}
      </aside>
      <div className={cn(collapsed ? "lg:ml-20" : "lg:ml-60")}>
        <CrmTopBar email={email} onSignOut={onSignOut} menu={menu} />
        <main className="min-w-0 px-4 pb-10 pt-7 lg:px-7">{children}</main>
      </div>
      <AddLeadDialog />
    </div>
  );
}

function AdminNavigation({
  onNavigate,
  collapsed,
  onExpand,
}: {
  onNavigate?: () => void;
  collapsed: boolean;
  onExpand?: () => void;
}) {
  const pathname = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-20 shrink-0 items-center justify-center border-b border-admin-sidebar-border px-4">
        {collapsed ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Expand Sidebar"
            title="Expand Sidebar"
            onClick={onExpand}
            className="h-12 w-12 shrink-0 font-display text-2xl font-bold hover:bg-admin-sidebar-hover"
          >
            <span aria-hidden="true" className="flex items-center"><span className="text-red">Z</span><span className="text-admin-sidebar-foreground">H</span></span>
          </Button>
        ) : (
          <img src={logo} alt="Zombie Houses" className="h-14 w-full object-contain" />
        )}
      </div>
      <nav className="flex-1 space-y-2 p-3" aria-label="Admin Navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Button
            key={to}
            variant="ghost"
            title={collapsed ? label : undefined}
            aria-label={label}
            onClick={() => {
              onNavigate?.();
              void navigate({ to });
            }}
            className={cn(
              "h-11 w-full justify-start gap-3",
              collapsed && "justify-center px-0",
              (to === "/admin" ? pathname === to : pathname.startsWith(to))
                ? "bg-red text-primary-foreground hover:bg-red/90 hover:text-primary-foreground"
                : "text-admin-sidebar-muted hover:bg-admin-sidebar-hover hover:text-admin-sidebar-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && label}
          </Button>
        ))}
      </nav>
    </div>
  );
}
