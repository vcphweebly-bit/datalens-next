"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from "recharts";

const axisStyle = {
  stroke: "rgba(243,239,230,0.28)",
  fontSize: 12,
};

const tooltipStyle = {
  background: "#181614",
  border: "1px solid rgba(243,239,230,0.12)",
  borderRadius: 18,
  color: "#f3efe6",
};

export function SubjectPerformanceChart({ data }: { data: { subject: string; average: number; benchmark: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} barCategoryGap={18}>
        <defs>
          <linearGradient id="avgFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#e0c46a" />
            <stop offset="100%" stopColor="#c9a227" />
          </linearGradient>
          <linearGradient id="benchmarkFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#f3efe6" />
            <stop offset="100%" stopColor="#b9ab8b" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgba(243,239,230,0.06)" />
        <XAxis dataKey="subject" tick={axisStyle} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={64} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="average" radius={[10, 10, 0, 0]} fill="url(#avgFill)" />
        <Bar dataKey="benchmark" radius={[10, 10, 0, 0]} fill="url(#benchmarkFill)" opacity={0.55} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GradeDistributionChart({ data }: { data: { grade: string; students: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="areaGlow" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#c9a227" stopOpacity={0.95} />
            <stop offset="100%" stopColor="#f3efe6" stopOpacity={0.08} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgba(243,239,230,0.05)" />
        <XAxis dataKey="grade" tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="students" stroke="#e0c46a" fill="url(#areaGlow)" strokeWidth={3} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function FailureChart({ data }: { data: { subject: string; failures: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} stroke="rgba(243,239,230,0.06)" />
        <XAxis dataKey="subject" tick={axisStyle} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={64} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="failures" radius={[10, 10, 0, 0]} fill="#d17c6b" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RiskChart({ data }: { data: { band: string; value: number; fill: string }[] }) {
  const recolored = data.map((item) => ({
    ...item,
    fill:
      item.band === "Low Risk" ? "#c9a227" : item.band === "Watchlist" ? "#e0c46a" : "#d17c6b",
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={recolored} dataKey="value" nameKey="band" innerRadius={72} outerRadius={102} paddingAngle={4} stroke="rgba(243,239,230,0.06)">
          {recolored.map((entry) => (
            <Cell key={entry.band} fill={entry.fill} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
      </PieChart>
    </ResponsiveContainer>
  );
}
