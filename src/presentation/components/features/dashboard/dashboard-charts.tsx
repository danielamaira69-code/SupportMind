"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryMetric, TrendPoint } from "@/domain/entities/dashboard";

type Props = {
  byCategory: CategoryMetric[];
  trends: TrendPoint[];
};

export function DashboardCharts({ byCategory, trends }: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-beige-200 bg-ivory-100 p-5 shadow-card">
        <h2 className="font-serif text-lg font-medium text-cocoa-900">
          Solicitudes por categoría
        </h2>
        <p className="mb-4 text-xs text-cocoa-600">
          Distribución actual según la base de datos.
        </p>
        {byCategory.length === 0 ? (
          <p className="py-16 text-center text-sm text-cocoa-600">
            No hay datos de categorías todavía.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5dccf" />
                <XAxis dataKey="categoryName" tick={{ fontSize: 12, fill: "#4a3b32" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#4a3b32" }} />
                <Tooltip />
                <Bar dataKey="count" name="Solicitudes" fill="#8c6239" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-beige-200 bg-ivory-100 p-5 shadow-card">
        <h2 className="font-serif text-lg font-medium text-cocoa-900">
          Tendencia (últimos 14 días)
        </h2>
        <p className="mb-4 text-xs text-cocoa-600">
          Solicitudes creadas vs. resueltas por día.
        </p>
        {trends.length === 0 ? (
          <p className="py-16 text-center text-sm text-cocoa-600">
            No hay movimientos recientes para graficar.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5dccf" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#4a3b32" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#4a3b32" }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="created"
                  name="Creadas"
                  stroke="#8c6239"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resueltas"
                  stroke="#4d7c5b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}