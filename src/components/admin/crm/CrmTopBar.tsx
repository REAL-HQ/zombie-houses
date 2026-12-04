import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Bell, LogOut, MessageSquare, Phone, Plus, Search, Settings, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useCrm } from "./CrmProvider";
import { ScoreBadge } from "./CrmWidgets";
import { computeLeadScore } from "@/lib/crm";
import { leadFullName, relativeTime } from "@/lib/seller-lead-admin";

export function CrmTopBar({
  email,
  onSignOut,
  menu,
}: {
  email: string;
  onSignOut: () => void;
  menu: React.ReactNode;
}) {
  const { leads, setAddOpen, reads, markRead } = useCrm();
  const location = useLocation();
  const showTest = new URLSearchParams(location.searchStr).get("test") === "1";
  const [q, setQ] = useState("");
  const [number, setNumber] = useState("");
  const [messageCount, setMessageCount] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadMessageCount() {
      let query = supabase.from("contact_messages").select("id", { count: "exact", head: true });
      if (!showTest) query = query.eq("is_test", false);
      const { count, error } = await query;
      if (active) setMessageCount(error ? null : (count ?? 0));
    }
    void loadMessageCount();
    const interval = window.setInterval(() => void loadMessageCount(), 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [showTest]);

  const matches = q.trim()
    ? leads
        .filter(
          (l) =>
            (showTest || !l.is_test) &&
            [l.address, l.first_name, l.last_name, l.phone, l.email].some((v) =>
              v?.toLowerCase().includes(q.toLowerCase()),
            ),
        )
        .slice(0, 7)
    : [];
  const notifications = leads.filter(
    (l) => (showTest || !l.is_test) && Date.parse(l.created_at) >= Date.now() - 30 * 86400000,
  );
  const unread = notifications.filter((l) => !reads.includes(l.id));
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-2 border-b bg-card px-4 lg:px-7">
      {menu}
      <div className="relative min-w-0 flex-1 lg:max-w-lg">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          aria-label="Global Lead Search"
          className="h-10 border-0 bg-muted/60 pl-9"
          placeholder="Search address, name, phone…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q && (
          <div className="absolute top-12 z-50 w-full rounded-lg border bg-popover p-2 shadow-lg">
            {matches.length ? (
              matches.map((l) => (
                <Button
                  key={l.id}
                  variant="ghost"
                  className="h-auto w-full justify-start whitespace-normal text-left"
                  onClick={() => {
                    setQ("");
                    void navigate({
                      to: "/admin/leads/$leadId",
                      params: { leadId: l.id },
                      search: { test: l.is_test ? 1 : 0 },
                    });
                  }}
                >
                  <span>
                    <strong className="block">{l.address}</strong>
                    <span className="text-xs text-muted-foreground">
                      {leadFullName(l)} {l.is_test ? "· TEST" : ""}
                    </span>
                  </span>
                </Button>
              ))
            ) : (
              <p className="p-3 text-sm text-muted-foreground">No Matching Leads</p>
            )}
          </div>
        )}
      </div>
      <Button className="lg:ml-auto" aria-label="Add Lead" onClick={() => setAddOpen(true)}>
        <Plus />
        <span className="hidden sm:inline">Add</span>
      </Button>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Phone Keypad">
            <Phone />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64">
          <h2 className="text-sm">Phone Keypad</h2>
          <Input
            aria-label="Phone Number"
            className="my-3"
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/[^\d+]/g, ""))}
          />
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "0", "⌫"].map((d) => (
              <Button
                key={d}
                variant="outline"
                onClick={() => setNumber(d === "⌫" ? number.slice(0, -1) : number + d)}
              >
                {d}
              </Button>
            ))}
          </div>
          <Button className="mt-3 w-full" disabled={!number} asChild={Boolean(number)}>
            {number ? <a href={`tel:${number}`}>Call</a> : <span>Call</span>}
          </Button>
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon" aria-label="Messages" className="relative" asChild>
        <Link to="/admin/messages" search={{ test: showTest }}>
          <MessageSquare />
          {messageCount !== null && messageCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red px-1 text-[10px] text-primary-foreground">
              {messageCount}
            </span>
          )}
        </Link>
      </Button>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Notifications ${unread.length}`}
            className="relative"
          >
            <Bell />
            {unread.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red px-1 text-[10px] text-primary-foreground">
                {unread.length}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[min(390px,calc(100vw-24px))] p-0">
          <div className="flex items-center justify-between border-b p-4">
            <h2 className="text-sm">Notifications {unread.length}</h2>
            <Button
              size="sm"
              variant="link"
              onClick={() => void markRead(notifications.map((l) => l.id))}
            >
              Mark All Read
            </Button>
          </div>
          <div className="max-h-[440px] overflow-y-auto">
            {notifications.length ? (
              notifications.slice(0, 30).map((l) => (
                <div key={l.id} className="border-b p-4">
                  <div className="flex items-start gap-3">
                    <ScoreBadge lead={l} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs">
                          {computeLeadScore(l).band === "hot" ? "Hot Lead Alert" : "New Lead"}
                        </h3>
                        {!reads.includes(l.id) && <span className="h-2 w-2 rounded-full bg-red" />}
                        {l.is_test && <span className="text-[10px] text-red">TEST</span>}
                      </div>
                      <p className="mt-1 text-sm">{leadFullName(l)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{l.address}</p>
                      <p className="mt-2 text-[10px] text-muted-foreground">
                        {relativeTime(l.created_at)}
                      </p>
                      <Link
                        className="mt-2 block text-xs font-semibold text-red"
                        to="/admin/leads/$leadId"
                        params={{ leadId: l.id }}
                        search={{ test: l.is_test ? 1 : 0 }}
                        onClick={() => void markRead([l.id])}
                      >
                        View Lead →
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="p-8 text-center text-sm text-muted-foreground">No New Leads</p>
            )}
          </div>
          <Link
            className="block p-4 text-center text-xs font-semibold text-red"
            to="/admin/leads"
            search={{ sort: "newest", test: showTest ? 1 : 0 }}
          >
            View All Notifications
          </Link>
        </PopoverContent>
      </Popover>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label="Account Menu"
            className="ml-1 rounded-full"
          >
            <UserRound />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="max-w-64 break-all text-xs">{email}</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link to="/admin/settings">
              <Settings />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onSignOut}>
            <LogOut />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
