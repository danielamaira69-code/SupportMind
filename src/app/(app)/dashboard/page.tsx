import Link from "next/link";
import type { FrequentIssue } from "@/domain/entities/dashboard";
import { container } from "@/infrastructure/container";
import { requireActor } from "@/app/(app)/current-actor";
import { DashboardCharts } from "@/presentation/components/features/dashboard/dashboard-charts";

export const instant = false;

export default async function DashboardPage() {
  const actor = await requireActor();
  const data = await container.getDashboardOverview(
    { userId: actor.id, role: actor.role },
    { days: 14 },
  );
  const isStaff = actor.role === "ADMIN" || actor.role === "AGENT";

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-cocoa-900">
            {isStaff ? "Panel operativo" : "Mis solicitudes"}
          </h1>
          <p className="text-sm text-cocoa-600">
            {isStaff
              ? "Indicadores calculados en tiempo real desde PostgreSQL."
              : "Resumen de tus solicitudes registradas y su estado actual."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/requests"
            className="rounded-lg border border-latte-400 bg-ivory-50 px-4 py-2 text-sm font-medium text-cocoa-800 hover:bg-beige-100"
          >
            Ver solicitudes
          </Link>
          {actor.role === "CLIENT" && (
            <Link
              href="/requests/new"
              className="rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 hover:bg-cocoa-900"
            >
              Nueva solicitud
            </Link>
          )}
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total" value={String(data.kpis.total)} />
        <KpiCard label="Pendientes" value={String(data.kpis.pending)} />
        <KpiCard label="En proceso" value={String(data.kpis.inProgress)} />
        <KpiCard label="Resueltas" value={String(data.kpis.resolved)} />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label={isStaff ? "Urgentes activas" : "Tus urgentes"}
          value={String(data.kpis.urgent)}
        />
        <KpiCard
          label="Tiempo medio resolución"
          value={data.kpis.avgResolutionHours !== null ? `${data.kpis.avgResolutionHours} h` : "—"}
        />
        <KpiCard
          label="Satisfacción media"
          value={data.kpis.avgSatisfaction !== null ? `${data.kpis.avgSatisfaction} / 5` : "—"}
        />
      </section>

      <DashboardCharts byCategory={data.byCategory} trends={data.trends} />

      <section className="rounded-xl border border-beige-200 bg-ivory-100 p-5 shadow-card">
        <h2 className="font-serif text-lg font-medium text-cocoa-900">
          {isStaff ? "Motivos / temas frecuentes" : "Tus temas recurrentes"}
        </h2>
        {data.frequentIssues.length === 0 ? (
          <p className="mt-3 text-sm text-cocoa-600">Todavía no hay solicitudes registradas.</p>
        ) : (
          <ul className="mt-4 divide-y divide-beige-200">
            {data.frequentIssues.map((item: FrequentIssue) => (
              <li
                key={`${item.title}-${item.priority}`}
                className="flex items-center justify-between gap-4 py-2.5 text-sm"
              >
                <span className="font-medium text-cocoa-900">{item.title}</span>
                <div className="flex items-center gap-3 text-xs text-cocoa-700">
                  <span>{item.priority}</span>
                  <span>{item.status}</span>
                  <span className="rounded-full bg-beige-200 px-2.5 py-0.5 font-semibold text-cocoa-900">
                    {item.count}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-beige-200 bg-ivory-100 p-4 shadow-card">
      <p className="text-xs font-medium uppercase tracking-wide text-cocoa-600">{label}</p>
      <p className="mt-1 font-serif text-2xl font-semibold text-cocoa-900">{value}</p>
    </div>
  );
}
