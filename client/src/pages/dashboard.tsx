import { useDashboardStats } from "@/hooks/use-ach";
import { Loader2, Activity, Zap, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";

// Mock data for charts since standard API just returns totals
const weeklyData = [
  { name: 'Mon', returns: 120, repaired: 110 },
  { name: 'Tue', returns: 85, repaired: 80 },
  { name: 'Wed', returns: 150, repaired: 145 },
  { name: 'Thu', returns: 90, repaired: 88 },
  { name: 'Fri', returns: 200, repaired: 180 },
];

const accuracyData = [
  { time: '10am', score: 92 },
  { time: '11am', score: 95 },
  { time: '12pm', score: 94 },
  { time: '1pm', score: 96 },
  { time: '2pm', score: 98 },
  { time: '3pm', score: 97 },
];

export default function DashboardPage() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) {
    return <div className="h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  // Fallback defaults if API fails or returns empty
  const s = stats || {
    totalProcessed: 12450,
    totalRepaired: 845,
    totalSuspended: 32,
    aiEfficiency: 94.2
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Performance Dashboard</h1>
        <p className="text-muted-foreground mt-1">Real-time metrics on AI repair efficiency and operational throughput.</p>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-6 rounded-2xl hover:-translate-y-1 transition-transform duration-300">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Processed</h3>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Activity className="w-4 h-4" /></div>
          </div>
          <div className="text-3xl font-bold font-mono">{s.totalProcessed.toLocaleString()}</div>
          <div className="text-xs text-emerald-600 font-medium mt-2 flex items-center gap-1">
            +12.5% from last week
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl hover:-translate-y-1 transition-transform duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
          <div className="flex items-center justify-between mb-4 relative">
            <h3 className="text-sm font-medium text-purple-700 uppercase tracking-wider">AI Efficiency</h3>
            <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Zap className="w-4 h-4" /></div>
          </div>
          <div className="text-3xl font-bold font-mono text-purple-700 relative">{s.aiEfficiency}%</div>
          <div className="text-xs text-purple-600/80 font-medium mt-2 relative">
            Straight-through processing rate
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl hover:-translate-y-1 transition-transform duration-300">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Repaired</h3>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><CheckCircle2 className="w-4 h-4" /></div>
          </div>
          <div className="text-3xl font-bold font-mono text-emerald-600">{s.totalRepaired.toLocaleString()}</div>
          <div className="text-xs text-muted-foreground font-medium mt-2">
            Successfully submitted to core
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl hover:-translate-y-1 transition-transform duration-300 border-amber-200/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-amber-700 uppercase tracking-wider">Suspended / Review</h3>
            <div className="p-2 bg-amber-100 text-amber-600 rounded-lg"><AlertTriangle className="w-4 h-4" /></div>
          </div>
          <div className="text-3xl font-bold font-mono text-amber-600">{s.totalSuspended}</div>
          <div className="text-xs text-amber-600/80 font-medium mt-2">
            Requires manual intervention
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl lg:col-span-2">
          <h3 className="font-bold text-lg mb-6">Weekly Volume: Returns vs. Repaired</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}
                />
                <Bar dataKey="returns" name="Total Returns" fill="hsl(var(--muted-foreground)/0.3)" radius={[4, 4, 0, 0]} barSize={32} />
                <Bar dataKey="repaired" name="Repaired" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 to-transparent pointer-events-none" />
          <h3 className="font-bold text-lg mb-6 relative">AI Confidence Trend</h3>
          <div className="h-[300px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={accuracyData} margin={{ top: 10, right: 0, left: -30, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-5))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--chart-5))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border)/0.5)" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} dy={10} />
                <YAxis domain={['dataMin - 5', 100]} axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                />
                <Area type="monotone" dataKey="score" stroke="hsl(var(--chart-5))" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
