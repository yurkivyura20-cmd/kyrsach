import React from 'react';
import {
  Printer,
  Download,
  ExternalLink,
  Calendar,
  Wallet,
  Clock,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import {
  CATEGORIES,
  getCategoryMeta,
  calculateTotalCost,
  calculateTotalDuration,
  formatCurrency,
  formatDuration,
  getGoogleMapsUrl,
} from '../utils/formatters';

export default function ReportPage({ trip, optimizationResult, onNavigate }) {
  if (!trip) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-8 text-center text-sm text-zinc-400">
        Оберіть або створіть подорож для формування звіту.
      </div>
    );
  }

  const locations = trip.locations || [];
  const totalCost = calculateTotalCost(locations);
  const totalDuration = calculateTotalDuration(locations);
  const budgetLimit = Number(trip.budgetLimit) || 0;

  const categoryStats = CATEGORIES.map((cat) => {
    const items = locations.filter((l) => l.category === cat.value);
    return {
      ...cat,
      count: items.length,
      cost: calculateTotalCost(items),
      duration: calculateTotalDuration(items),
    };
  }).filter((c) => c.count > 0);

  const handleExportCsv = () => {
    const header = ['№', 'Назва', 'Місто', 'Категорія', 'Тривалість (хв)', 'Вартість (грн)', 'Широта', 'Довгота', 'Google Maps'];
    const rows = locations.map((loc, idx) => [
      idx + 1,
      `"${(loc.name || '').replace(/"/g, '""')}"`,
      `"${(loc.city || '').replace(/"/g, '""')}"`,
      getCategoryMeta(loc.category).label,
      Number(loc.duration) || 0,
      Number(loc.cost) || 0,
      loc.lat ?? '',
      loc.lng ?? '',
      getGoogleMapsUrl(loc),
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `route-report-${trip.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      trip,
      summary: {
        locationsCount: locations.length,
        totalDurationMinutes: totalDuration,
        totalCostUah: totalCost,
        optimizationMetrics: optimizationResult?.metrics || null,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `route-report-${trip.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Панель дій (приховується при друку) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад до карти
          </button>
          <span className="text-xs text-zinc-400">
            Друкована звітна форма маршруту подорожі
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={locations.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 disabled:opacity-40 cursor-pointer transition"
          >
            <Download className="h-3.5 w-3.5" />
            Експорт CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={locations.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 disabled:opacity-40 cursor-pointer transition"
          >
            <Download className="h-3.5 w-3.5" />
            Експорт JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer transition"
          >
            <Printer className="h-3.5 w-3.5" />
            Друкувати / Зберегти PDF
          </button>
        </div>
      </div>

      {/* Друкований звіт */}
      <div className="print-surface rounded-2xl border border-zinc-800 bg-zinc-900/90 p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Звітний документ маршруту · RouteOptima
            </div>
            <h1 className="mt-1 text-xl font-bold text-zinc-100">{trip.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {trip.startDate || '—'} — {trip.endDate || '—'}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                Локацій: {locations.length}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Час активності: {formatDuration(totalDuration)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5" />
                Витрати: {formatCurrency(totalCost)}
                {budgetLimit > 0 ? ` (ліміт: ${formatCurrency(budgetLimit)})` : ''}
              </span>
            </div>
          </div>

          {optimizationResult?.metrics && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
              <div className="font-bold text-emerald-300">Показники оптимізації (TSP)</div>
              <div className="mt-1 text-zinc-300">
                Відстань: <strong>{optimizationResult.metrics.afterDistanceKm} км</strong>{' '}
                (було {optimizationResult.metrics.beforeDistanceKm} км)
              </div>
              <div className="text-zinc-300">
                Економія: <strong>{optimizationResult.metrics.savedKm} км</strong> (
                {optimizationResult.metrics.savedPercent}%)
              </div>
            </div>
          )}
        </div>

        {/* Розподіл за категоріями */}
        {categoryStats.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-zinc-200 mb-2.5">
              Аналітика за категоріями
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {categoryStats.map((cat) => (
                <div
                  key={cat.value}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
                >
                  <div className="text-xs font-bold text-zinc-200">{cat.label}</div>
                  <div className="mt-1 text-xs text-zinc-400">
                    Точок: <strong className="text-zinc-200">{cat.count}</strong>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Час: <strong className="text-zinc-200">{formatDuration(cat.duration)}</strong>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Витрати:{' '}
                    <strong className="text-zinc-200">{formatCurrency(cat.cost)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Таблиця маршруту */}
        <div>
          <h2 className="text-sm font-bold text-zinc-200 mb-2.5">
            Детальний маршрут по точках
          </h2>
          {locations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
              У цій подорожі ще немає доданих локацій.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950/80 text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">#</th>
                    <th className="px-3 py-2.5 font-semibold">Назва локації</th>
                    <th className="px-3 py-2.5 font-semibold">Категорія</th>
                    <th className="px-3 py-2.5 font-semibold">Тривалість</th>
                    <th className="px-3 py-2.5 font-semibold">Вартість</th>
                    <th className="px-3 py-2.5 font-semibold">Координати</th>
                    <th className="px-3 py-2.5 font-semibold no-print">Карта</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {locations.map((loc, idx) => (
                    <tr key={loc.id} className="hover:bg-zinc-800/30">
                      <td className="px-3 py-2.5 font-bold text-emerald-400">{idx + 1}</td>
                      <td className="px-3 py-2.5 font-medium text-zinc-100">
                        {loc.name}
                        {loc.city && (
                          <span className="ml-1.5 text-[11px] text-zinc-400">
                            ({loc.city})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-300">
                        {getCategoryMeta(loc.category).label}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-300">
                        {formatDuration(loc.duration)}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-300">
                        {Number(loc.cost) > 0 ? formatCurrency(loc.cost) : 'Безкоштовно'}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-400">
                        {Number(loc.lat).toFixed(4)}, {Number(loc.lng).toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 no-print">
                        <a
                          href={getGoogleMapsUrl(loc)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Google Maps
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
