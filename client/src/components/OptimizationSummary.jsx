import React from 'react';
import { Sparkles, Route, Clock, TrendingDown } from 'lucide-react';

export default function OptimizationSummary({ metrics }) {
  if (!metrics) return null;

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/70 via-zinc-900 to-teal-950/60 p-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-zinc-950">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-zinc-100">
              Результат оптимізації (Nearest Neighbor + 2-opt)
            </h3>
            <p className="text-xs text-zinc-400">
              Порівняння маршруту до та після алгоритмічної оптимізації
            </p>
          </div>
        </div>

        {metrics.savedPercent > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-zinc-950 shadow-xs">
            <TrendingDown className="h-3.5 w-3.5" />
            Економія {metrics.savedPercent}%
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-zinc-950/70 p-3 border border-zinc-800">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Route className="h-3.5 w-3.5 text-zinc-500" />
            Відстань маршруту
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xs line-through text-zinc-500">
              {metrics.beforeDistanceKm} км
            </span>
            <span className="text-base font-bold text-zinc-100">
              {metrics.afterDistanceKm} км
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-zinc-950/70 p-3 border border-zinc-800">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            Час у дорозі
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xs line-through text-zinc-500">
              {metrics.beforeTravelMinutes} хв
            </span>
            <span className="text-base font-bold text-zinc-100">
              {metrics.afterTravelMinutes} хв
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-emerald-500/10 p-3 border border-emerald-500/30">
          <div className="text-xs font-medium text-emerald-300">Чиста економія</div>
          <div className="mt-1 text-base font-bold text-emerald-400">
            -{metrics.savedKm} км / -{metrics.savedMinutes} хв
          </div>
        </div>
      </div>
    </div>
  );
}
