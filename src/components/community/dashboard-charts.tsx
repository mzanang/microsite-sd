"use client";

import { CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardChartPoint, DashboardStatusPoint } from "@/lib/kb/dashboard-data";

export function DashboardActivityCharts({
  chart,
  status,
  statusTotal,
}: {
  chart: DashboardChartPoint[];
  status: DashboardStatusPoint[];
  statusTotal: number;
}) {
  return (
    <section id="statistics" className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,.8fr)]">
      <article className="rounded-2xl border border-[#dbe6f5] bg-white p-5 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">Aktivitas komunitas</p>
            <h2 className="mt-1 text-xl font-extrabold text-[#102d62]">Pengumpulan dan pemeriksaan</h2>
          </div>
          <span className="rounded-lg bg-[#edf4ff] px-3 py-2 text-xs font-bold text-[#1264c5]">6 bulan terakhir</span>
        </div>
        <div className="mt-5 h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 8, right: 8, bottom: 4, left: -20 }}>
              <CartesianGrid stroke="#e6eef8" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#6683a6", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "#6683a6", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #dbe6f5", fontSize: 12 }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="submissions" name="Pengumpulan" stroke="#1473e6" strokeWidth={3} dot={{ r: 4, fill: "#1473e6" }} />
              <Line type="monotone" dataKey="reviewed" name="Pemeriksaan" stroke="#16b979" strokeWidth={3} dot={{ r: 4, fill: "#16b979" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </article>
      <article id="status" className="rounded-2xl border border-[#dbe6f5] bg-white p-5 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">Ringkasan status</p>
        <h2 className="mt-1 text-xl font-extrabold text-[#102d62]">Status pengumpulan</h2>
        <div className="mt-3 h-[190px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={status} dataKey="value" nameKey="name" innerRadius={54} outerRadius={78} paddingAngle={3}>
                {status.map((item) => (
                  <Cell key={item.name} fill={item.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #dbe6f5", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <p className="-mt-28 text-center text-2xl font-extrabold text-[#102d62]">{statusTotal}</p>
        <p className="mt-20 text-center text-xs font-semibold text-[#6683a6]">Total data terukur</p>
        <div className="mt-4 space-y-2">
          {status.map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-[#34577f]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name}
              </span>
              <span className="font-extrabold text-[#102d62]">{item.value}</span>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}

export function StatusPieChart({ status }: { status: DashboardStatusPoint[] }) {
  return (
    <div className="mt-4 h-48">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={status} dataKey="value" nameKey="name" innerRadius={48} outerRadius={70} paddingAngle={3}>
            {status.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

