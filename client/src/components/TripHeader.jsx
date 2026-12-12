import React, { useState, useEffect } from 'react';
import {
  Compass,
  Plus,
  Trash2,
  Calendar,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  Save,
  Share2,
  Check,
} from 'lucide-react';
import {
  calculateTotalCost,
  calculateTotalDuration,
  formatCurrency,
  formatDuration,
} from '../utils/formatters';

export default function TripHeader({
  trips,
  currentTrip,
  onSelectTrip,
  onCreateTrip,
  onUpdateTripMeta,
  onDeleteTrip,
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budgetLimit, setBudgetLimit] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (currentTrip) {
      setName(currentTrip.name || '');
      setStartDate(currentTrip.startDate || '');
      setEndDate(currentTrip.endDate || '');
      setBudgetLimit(currentTrip.budgetLimit ?? 0);
    }
  }, [currentTrip]);

  const totalCost = calculateTotalCost(currentTrip?.locations || []);
  const totalDuration = calculateTotalDuration(currentTrip?.locations || []);
  const limit = Number(budgetLimit) || 0;
  const isExceeded = limit > 0 && totalCost > limit;
  const budgetPercent = limit > 0 ? Math.min(100, Math.round((totalCost / limit) * 100)) : 0;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateTrip({
      name: newName.trim(),
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      budgetLimit: 5000,
      locations: [],
    });
    setNewName('');
    setIsCreating(false);
  };

  const handleSaveMeta = (e) => {
    e.preventDefault();
    if (!currentTrip || !name.trim()) return;
    onUpdateTripMeta({
      name: name.trim(),
      startDate,
      endDate,
      budgetLimit: Number(budgetLimit) || 0,
    });
  };

  const handleShare = async () => {
    if (!currentTrip) return;
    const url = new URL(window.location.href);
    url.searchParams.set('trip', currentTrip.id);
    window.history.replaceState({}, '', url.toString());
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <header className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4 shadow-xl backdrop-blur-md">
      {/* Верхня панель: логотип + вибір подорожі */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-zinc-950 shadow-md shadow-emerald-950/50">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-zinc-100 tracking-tight leading-tight">
              RouteOptima
            </h1>
            <p className="text-xs text-zinc-400">
              Інтерактивне планування подорожей та оптимізація маршрутів (TSP)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currentTrip?.id || ''}
            onChange={(e) => onSelectTrip(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-medium text-zinc-100 focus:border-emerald-500 focus:outline-none"
          >
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.locations?.length || 0} точок)
              </option>
            ))}
          </select>

          {!isCreating ? (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer transition"
            >
              <Plus className="h-4 w-4" />
              Нова подорож
            </button>
          ) : (
            <form onSubmit={handleCreate} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Назва подорожі..."
                className="rounded-xl border border-emerald-500 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-3 py-1.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-xl border border-zinc-700 px-2.5 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Скасувати
              </button>
            </form>
          )}

          {currentTrip && (
            <button
              type="button"
              onClick={handleShare}
              title="Скопіювати посилання на цю подорож"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 cursor-pointer transition"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Скопійовано!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-sky-400" />
                  Поділитися
                </>
              )}
            </button>
          )}

          {currentTrip && trips.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteTrip(currentTrip.id)}
              title="Видалити поточну подорож"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Параметри поточної подорожі + Бюджет */}
      {currentTrip && (
        <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <form
            onSubmit={handleSaveMeta}
            className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mb-1">
                Назва
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mb-1">
                <Calendar className="h-3 w-3" /> Початок
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none [color-scheme:dark]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mb-1">
                <Calendar className="h-3 w-3" /> Кінець
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none [color-scheme:dark]"
              />
            </div>

            <div className="flex items-end gap-1.5">
              <div className="flex-1">
                <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mb-1">
                  <Wallet className="h-3 w-3" /> Бюджет (грн)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                title="Зберегти параметри подорожі"
                className="rounded-xl bg-zinc-100 p-2 text-zinc-950 hover:bg-white cursor-pointer"
              >
                <Save className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Індикатор бюджету та тривалості */}
          <div className="lg:col-span-4 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">
                Витрати: {formatCurrency(totalCost)}
                {limit > 0 ? ` / ${formatCurrency(limit)}` : ''}
              </span>
              <span className="text-zinc-400">
                Разом часу: <strong className="text-zinc-200">{formatDuration(totalDuration)}</strong>
              </span>
            </div>

            {limit > 0 && (
              <div className="mt-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full transition-all ${
                      isExceeded ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${budgetPercent}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-1 text-xs">
                  {isExceeded ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Ліміт перевищено на {formatCurrency(totalCost - limit)}!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      У межах бюджету (залишок {formatCurrency(limit - totalCost)})
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
