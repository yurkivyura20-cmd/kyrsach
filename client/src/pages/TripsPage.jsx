import React, { useState } from 'react';
import {
  Plus,
  MapPin,
  Calendar,
  Wallet,
  Clock,
  Trash2,
  ArrowRight,
  FileSpreadsheet,
  Compass,
} from 'lucide-react';
import {
  calculateTotalCost,
  calculateTotalDuration,
  formatCurrency,
  formatDuration,
} from '../utils/formatters';

export default function TripsPage({
  trips = [],
  currentTripId,
  onSelectTrip,
  onCreateTrip,
  onDeleteTrip,
  onNavigate,
}) {
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [budgetLimit, setBudgetLimit] = useState(5000);

  const totalLocationsCount = trips.reduce(
    (sum, t) => sum + (t.locations?.length || 0),
    0
  );
  const totalBudgetAll = trips.reduce(
    (sum, t) => sum + calculateTotalCost(t.locations || []),
    0
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onCreateTrip({
      name: name.trim(),
      startDate,
      endDate,
      budgetLimit: Number(budgetLimit) || 0,
      locations: [],
    });
    setName('');
    onNavigate('planner');
  };

  return (
    <div className="space-y-4">
      {/* Загальна статистика */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4">
          <div className="text-xs font-medium text-zinc-400">Усього подорожей</div>
          <div className="mt-1 text-2xl font-bold text-zinc-100">{trips.length}</div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4">
          <div className="text-xs font-medium text-zinc-400">Збережених локацій</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">
            {totalLocationsCount}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4">
          <div className="text-xs font-medium text-zinc-400">Сумарні витрати</div>
          <div className="mt-1 text-2xl font-bold text-amber-400">
            {formatCurrency(totalBudgetAll)}
          </div>
        </div>
      </div>

      {/* Форма швидкого створення нової подорожі */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4"
      >
        <h2 className="text-sm font-bold text-zinc-100 mb-3 flex items-center gap-2">
          <Plus className="h-4 w-4 text-emerald-400" />
          Створити нову подорож
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Назва подорожі *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Наприклад: Вікенд у Празі"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Початок
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Завершення
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Бюджет (грн)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="self-end rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer transition"
            >
              Створити
            </button>
          </div>
        </div>
      </form>

      {/* Список подорожей */}
      {trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
          Поки що немає жодної подорожі. Створіть першу за допомогою форми вище.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {trips.map((trip) => {
            const locs = trip.locations || [];
            const cost = calculateTotalCost(locs);
            const duration = calculateTotalDuration(locs);
            const isActive = trip.id === currentTripId;

            return (
              <div
                key={trip.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isActive
                    ? 'border-emerald-500/60 bg-zinc-900 shadow-lg shadow-emerald-950/20'
                    : 'border-zinc-800 bg-zinc-900/80 hover:border-zinc-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Compass className="h-4 w-4 shrink-0 text-emerald-400" />
                      <h3 className="truncate text-base font-bold text-zinc-100">
                        {trip.name}
                      </h3>
                    </div>
                    {isActive && (
                      <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        Активна
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                      <span>
                        {trip.startDate || '—'} → {trip.endDate || '—'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                      <span>Точок у маршруті: {locs.length}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-zinc-500" />
                      <span>Час активності: {formatDuration(duration)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-zinc-500" />
                      <span>
                        Витрати: {formatCurrency(cost)}
                        {trip.budgetLimit > 0
                          ? ` / ${formatCurrency(trip.budgetLimit)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-zinc-800">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrip(trip.id);
                        onNavigate('planner');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer transition"
                    >
                      Планувальник
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrip(trip.id);
                        onNavigate('report');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer transition"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Звіт
                    </button>
                  </div>

                  {trips.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteTrip(trip.id)}
                      title="Видалити подорож"
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
