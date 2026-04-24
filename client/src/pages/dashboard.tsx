import { Activity, AlertTriangle, CheckCircle2, Loader2, Zap } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDashboardStats } from "@/hooks/use-ach";

const weeklyData = [
  { name: "Mon", returns: 120, repaired: 110 },
  { name: "Tue", returns: 85, repaired: 80 },
  { name: "Wed", returns: 150, repaired: 145 },
  { name: "Thu", returns: 90, repaired: 88 },
  { name: "Fri", returns: 200, repaired: 180 },
];

const accuracyData = [
  { time: "10am", score: 92 },
  { time: "11am", score: 95 },
  { time: "12pm", score: 94 },
  { time: "1pm", score: 96 },
  { time: "2pm", score: 98 },
  { time: "3pm", score: 97 },
];

export default function DashboardPage() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const s = stats || {
    totalProcessed: 12450,
    totalRepaired: 845,
    totalSuspended: 32,
    aiEfficiency: 94.2,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground sm:text-3xl">Performance Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Local demo metrics for ACH repair throughput and case handling.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Total Processed</h3>
            <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-bold sm:text-3xl">{s.totalProcessed.toLocaleString()}</div>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600">+12.5% from last week</div>
        </div>

        <div className="glass-card relative overflow-hidden rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-purple-500/10 blur-3xl" />
          <div className="relative mb-4 flex items-center justify-between">
            <h3 className="text-sm font-medium uppercase tracking-wider text-purple-700">Repair Efficiency</h3>
            <div className="rounded-lg bg-purple-100 p-2 text-purple-600">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="relative font-mono text-2xl font-bold text-purple-700 sm:text-3xl">{s.aiEfficiency}%</div>
          <div className="relative mt-2 text-xs font-medium text-purple-600/80">Straight-through processing rate</div>
        </div>

        <div className="glass-card rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Total Repaired</h3>
            <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-600 sm:text-3xl">{s.totalRepaired.toLocaleString()}</div>
          <div className="mt-2 text-xs font-medium text-muted-foreground">Successfully submitted to the repair flow</div>
        </div>

        <div className="glass-card rounded-2xl border-amber-200/50 p-6 transition-transform duration-300 hover:-translate-y-1">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-medium uppercase tracking-wider text-amber-700">Suspended / Review</h3>
            <div className="rounded-lg bg-amber-100 p-2 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-bold text-amber-600 sm:text-3xl">{s.totalSuspended}</div>
          <div className="mt-2 text-xs font-medium text-amber-600/80">Requires manual intervention</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="glass-card rounded-2xl p-4 sm:p-6 xl:col-span-2">
          <h3 className="mb-6 text-lg font-bold">Weekly Volume: Returns vs. Repaired</h3>
          <div className="h-[280px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted)/0.5)" }}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid hsl(var(--border))",
                    boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
                  }}
                />
                <Bar dataKey="returns" name="Total Returns" fill="hsl(var(--muted-foreground)/0.3)" radius={[4, 4, 0, 0]} barSize={32} />
                <Bar dataKey="repaired" name="Repaired" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card relative overflow-hidden rounded-2xl p-4 sm:p-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-purple-500/5 to-transparent" />
          <h3 className="relative mb-6 text-lg font-bold">Confidence Trend</h3>
          <div className="relative h-[280px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={accuracyData} margin={{ top: 10, right: 0, left: -30, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-5))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--chart-5))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border)/0.5)" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} dy={10} />
                <YAxis domain={["dataMin - 5", 100]} axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }} />
                <Area type="monotone" dataKey="score" stroke="hsl(var(--chart-5))" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
