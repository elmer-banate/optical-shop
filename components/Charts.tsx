"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { peso } from "@/lib/fmt";

const kfmt = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}K` : String(v));

export function RevenueAreaChart({ data }: { data: { week: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="week" fontSize={11} axisLine={false} tickLine={false} dy={6} />
        <YAxis fontSize={11} axisLine={false} tickLine={false} tickFormatter={kfmt} width={40} />
        <Tooltip formatter={(v) => peso(Number(v))} />
        <Area type="monotone" dataKey="revenue" stroke="#ef4444" strokeWidth={2.5} fill="url(#revFill)" dot={{ r: 3.5, fill: "#ef4444" }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CashFlowChart({ data }: { data: { name: string; value: number; color: string }[] }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return <div className="empty-state"><strong>No cash flow yet</strong><p>Payments and expenses recorded this month will appear here.</p></div>;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-[220px] w-[220px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" strokeWidth={2}
              label={({ percent }) => `${Math.round((percent ?? 0) * 100)}%`} labelLine={false} fontSize={11} fontWeight={700} fill="#fff">
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip formatter={(v) => peso(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-3 text-sm sm:w-auto">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
            <div><div className="font-semibold">{d.name}</div><div className="text-xs text-slate-500">{peso(d.value)}</div></div>
          </li>
        ))}
      </ul>
    </div>
  );
}


export function DailyChart({ data }: { data: { day: string; sales: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
        <Line dataKey="sales" stroke="#0f766e" dot={false} /></LineChart>
    </ResponsiveContainer>
  );
}
export function WeeklyChart({ data }: { data: { week: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="week" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
        <Line dataKey="revenue" stroke="#0f766e" dot /></LineChart>
    </ResponsiveContainer>
  );
}
export function TopChart({ data }: { data: { name: string; qty: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ left: 60 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" fontSize={11} /><YAxis type="category" dataKey="name" fontSize={11} width={120} /><Tooltip />
        <Bar dataKey="qty" fill="#0f766e" /></BarChart>
    </ResponsiveContainer>
  );
}
