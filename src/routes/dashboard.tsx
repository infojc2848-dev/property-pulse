import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Home,
  Search,
  Users,
  Flame,
  Clock,
  Lock,
  LogOut,
  Sparkles,
} from "lucide-react";

import { supabase, type Lead, type LeadStatus } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

const STORAGE_KEY = "propertyleads:pin_ok";

function DashboardPage() {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setUnlocked(sessionStorage.getItem(STORAGE_KEY) === "1");
  }, []);

  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />;
  return <Dashboard onLock={() => setUnlocked(false)} />;
}

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const expected = (import.meta.env.VITE_DASHBOARD_PIN as string) || "2468";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === expected) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      onUnlock();
    } else {
      setError(true);
      setPin("");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-sm rounded-2xl border border-border/70 bg-card p-7 shadow-[var(--shadow-elevated)]"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <div
              className="text-base font-semibold"
              style={{ fontFamily: "Fraunces, serif" }}
            >
              Agent Access
            </div>
            <div className="text-xs text-muted-foreground">Enter your team PIN</div>
          </div>
        </div>
        <Label className="text-xs">PIN</Label>
        <Input
          autoFocus
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setError(false);
          }}
          className="mt-1.5 tracking-widest"
          placeholder="••••"
        />
        {error && (
          <p className="mt-2 text-xs text-destructive">Incorrect PIN. Try again.</p>
        )}
        <Button type="submit" className="mt-5 w-full">
          Unlock dashboard
        </Button>
        <Link
          to="/"
          className="mt-4 block text-center text-xs text-muted-foreground hover:text-foreground"
        >
          ← Back to inquiry form
        </Link>
      </motion.form>
    </div>
  );
}

function Dashboard({ onLock }: { onLock: () => void }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [scoreFilter, setScoreFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Lead | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) console.error(error);
      setLeads((data as Lead[]) || []);
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const hotWeek = leads.filter(
      (l) => l.status === "Hot" && new Date(l.created_at).getTime() >= weekAgo,
    ).length;
    return { total: leads.length, hotWeek };
  }, [leads]);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of leads) {
      const t = l.property_type || "Unknown";
      map.set(t, (map.get(t) || 0) + 1);
    }
    return Array.from(map, ([type, count]) => ({ type, count }));
  }, [leads]);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (typeFilter !== "all" && l.property_type !== typeFilter) return false;
      if (scoreFilter !== "all") {
        const s = l.score ?? -1;
        if (scoreFilter === "high" && s < 75) return false;
        if (scoreFilter === "mid" && (s < 40 || s >= 75)) return false;
        if (scoreFilter === "low" && (s < 0 || s >= 40)) return false;
        if (scoreFilter === "unscored" && l.score !== null) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !l.name?.toLowerCase().includes(q) &&
          !l.email?.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [leads, statusFilter, typeFilter, scoreFilter, search]);

  const propertyTypes = useMemo(
    () => Array.from(new Set(leads.map((l) => l.property_type).filter(Boolean))) as string[],
    [leads],
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-card/60 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Home className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div
                className="text-base font-semibold"
                style={{ fontFamily: "Fraunces, serif" }}
              >
                PropertyLeads
              </div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Agent Dashboard
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              sessionStorage.removeItem(STORAGE_KEY);
              onLock();
            }}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Lock
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <StatCard
            label="Total Leads"
            value={loading ? "—" : stats.total.toString()}
            icon={<Users className="h-4 w-4" />}
            tone="primary"
          />
          <StatCard
            label="Hot Leads · This Week"
            value={loading ? "—" : stats.hotWeek.toString()}
            icon={<Flame className="h-4 w-4" />}
            tone="hot"
          />
          <StatCard
            label="Avg. Response Time"
            value="2.4 hrs"
            icon={<Clock className="h-4 w-4" />}
            tone="muted"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mt-6 rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3
              className="text-sm font-semibold text-foreground"
              style={{ fontFamily: "Fraunces, serif" }}
            >
              Leads by property type
            </h3>
            <span className="text-xs text-muted-foreground">{leads.length} total</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="type"
                  tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                  axisLine={{ stroke: "var(--color-border)" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                  axisLine={{ stroke: "var(--color-border)" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6 rounded-2xl border border-border/70 bg-card shadow-[var(--shadow-soft)]"
        >
          <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-nowrap">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full lg:w-[130px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All status</SelectItem>
                  <SelectItem value="Hot">Hot</SelectItem>
                  <SelectItem value="Warm">Warm</SelectItem>
                  <SelectItem value="Cold">Cold</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full lg:w-[150px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  {propertyTypes.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={scoreFilter} onValueChange={setScoreFilter}>
                <SelectTrigger className="w-full lg:w-[150px]">
                  <SelectValue placeholder="Score" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All scores</SelectItem>
                  <SelectItem value="high">High (75+)</SelectItem>
                  <SelectItem value="mid">Medium (40–74)</SelectItem>
                  <SelectItem value="low">Low (&lt;40)</SelectItem>
                  <SelectItem value="unscored">Unscored</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Score</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Agent</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {filtered.map((l, i) => (
                    <motion.tr
                      key={l.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(i * 0.015, 0.15) }}
                      onClick={() => setSelected(l)}
                      className="cursor-pointer border-b border-border/40 transition-colors hover:bg-accent/40"
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-foreground">{l.name}</div>
                        <div className="text-xs text-muted-foreground">{l.email}</div>
                      </td>
                      <td className="px-5 py-3">
                        <ScorePill score={l.score} />
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {l.assigned_agent || "—"}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {formatDate(l.created_at)}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
            {!loading && filtered.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                No leads match your filters.
              </div>
            )}
            {loading && (
              <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                Loading leads…
              </div>
            )}
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-border/40 md:hidden">
            <AnimatePresence initial={false}>
              {filtered.map((l) => (
                <motion.button
                  key={l.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelected(l)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-accent/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-foreground">{l.name}</div>
                    <div className="truncate text-xs text-muted-foreground">{l.email}</div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StatusBadge status={l.status} />
                      <span className="text-xs text-muted-foreground">
                        {formatDate(l.created_at)}
                      </span>
                    </div>
                  </div>
                  <ScorePill score={l.score} />
                </motion.button>
              ))}
            </AnimatePresence>
            {!loading && filtered.length === 0 && (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                No leads match your filters.
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <LeadDetail lead={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "primary" | "hot" | "muted";
}) {
  const toneClass =
    tone === "primary"
      ? "bg-primary/10 text-primary"
      : tone === "hot"
        ? "bg-hot/15 text-hot"
        : "bg-muted text-muted-foreground";
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", toneClass)}>
          {icon}
        </div>
      </div>
      <div
        className="mt-3 text-3xl font-semibold text-foreground"
        style={{ fontFamily: "Fraunces, serif" }}
      >
        {value}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: LeadStatus | null }) {
  if (!status) return <Badge variant="outline">—</Badge>;
  const styles: Record<LeadStatus, string> = {
    Hot: "bg-hot text-hot-foreground hover:bg-hot",
    Warm: "bg-warm text-warm-foreground hover:bg-warm",
    Cold: "bg-cold text-cold-foreground hover:bg-cold",
  };
  return <Badge className={cn("border-transparent", styles[status])}>{status}</Badge>;
}

function ScorePill({ score }: { score: number | null }) {
  if (score === null || score === undefined) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const tone =
    score >= 75
      ? "bg-hot/10 text-hot"
      : score >= 40
        ? "bg-warm/20 text-foreground"
        : "bg-cold/10 text-cold";
  return (
    <span
      className={cn(
        "inline-flex min-w-[42px] items-center justify-center rounded-md px-2 py-1 text-xs font-semibold tabular-nums",
        tone,
      )}
    >
      {Math.round(score)}
    </span>
  );
}

function LeadDetail({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  return (
    <Dialog open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {lead && (
          <>
            <DialogHeader>
              <DialogTitle
                className="text-2xl"
                style={{ fontFamily: "Fraunces, serif" }}
              >
                {lead.name}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <StatusBadge status={lead.status} />
                <ScorePill score={lead.score} />
                <span className="text-xs text-muted-foreground">
                  {formatDate(lead.created_at)}
                </span>
              </div>
            </DialogHeader>

            {lead.ai_summary && (
              <div className="mt-2 rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Reasoning
                </div>
                <p className="text-sm leading-relaxed text-foreground">{lead.ai_summary}</p>
              </div>
            )}

            <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              <Detail label="Email" value={lead.email} />
              <Detail label="Phone" value={lead.phone} />
              <Detail label="Property Type" value={lead.property_type} />
              <Detail label="Budget" value={lead.budget_range} />
              <Detail label="Preferred Location" value={lead.preferred_location} />
              <Detail label="Urgency" value={lead.urgency} />
              <Detail label="Assigned Agent" value={lead.assigned_agent} />
            </dl>

            {lead.requirements && (
              <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-4">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Requirements
                </div>
                <p className="whitespace-pre-wrap text-sm text-foreground">
                  {lead.requirements}
                </p>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-foreground">{value ?? "—"}</dd>
    </div>
  );
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
