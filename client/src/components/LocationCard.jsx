import React from 'react';
import {
  Clock,
  Wallet,
  MapPin,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Navigation,
  Check,
  Pencil,
  ExternalLink,
} from 'lucide-react';
import {
  getCategoryMeta,
  formatDuration,
  formatCurrency,
  getGoogleMapsUrl,
} from '../utils/formatters';

/**
 * Універсальна перевикористовувана компонента картки локації.
 * Використовується у 3 місцях застосунку:
 *  1) variant="catalog"  — у каталозі популярних та знайдених місць;
 *  2) variant="selected" — у списку обраних локацій поточної подорожі;
 *  3) variant="timeline" — у фінальному оптимізованому маршруті (таймлайні) по днях.
 */
export default function LocationCard({
  location,
  variant = 'selected',
  index,
  isFirst = false,
  isLast = false,
  isAdded = false,
  isActive = false,
  onAdd,
  onRemove,
  onMoveUp,
  onMoveDown,
  onEdit,
  onFocus,
}) {
  const catMeta = getCategoryMeta(location.category);

  return (
    <div
      onClick={() => onFocus && onFocus(location)}
      className={`group rounded-xl border bg-zinc-900/90 p-3.5 transition-all ${
        onFocus ? 'cursor-pointer' : ''
      } ${
        isActive
          ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg shadow-emerald-950/30'
          : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900'
      }`}
    >
      {/* Верхній рядок: номер/місто + назва + категорія */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          {(variant === 'selected' || variant === 'timeline') && (
            <span
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-zinc-950 shadow-xs"
              style={{ backgroundColor: catMeta.dotColor }}
            >
              {variant === 'timeline' ? location.orderIndex || index + 1 : index + 1}
            </span>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="font-semibold text-zinc-100 text-sm leading-snug truncate">
                {location.name}
              </h4>
              {variant === 'catalog' && location.city && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-zinc-300">
                  <MapPin className="h-3 w-3 text-emerald-400" />
                  {location.city}
                </span>
              )}
            </div>

            {variant === 'catalog' && location.description && (
              <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{location.description}</p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${catMeta.badgeClass}`}
        >
          {catMeta.label}
        </span>
      </div>

      {/* Інформація про переїзд у таймлайні */}
      {variant === 'timeline' && location.legDistanceKm > 0 && (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 text-xs text-emerald-300">
          <Navigation className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>
            Переїзд від попередньої точки:{' '}
            <strong className="font-semibold text-emerald-200">{location.legDistanceKm} км</strong>{' '}
            (~{location.legTravelMinutes} хв)
          </span>
        </div>
      )}

      {/* Нижній рядок: тривалість, вартість та дії */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-zinc-800/80">
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1" title="Орієнтовний час перебування">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            {formatDuration(location.duration)}
          </span>
          <span className="inline-flex items-center gap-1" title="Орієнтовна вартість">
            <Wallet className="h-3.5 w-3.5 text-zinc-500" />
            {Number(location.cost) > 0 ? formatCurrency(location.cost) : 'Безкоштовно'}
          </span>
        </div>

        {/* Кнопки дій залежно від варіанта */}
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <a
            href={getGoogleMapsUrl(location)}
            target="_blank"
            rel="noopener noreferrer"
            title="Відкрити локацію в Google Maps"
            aria-label={`Відкрити ${location.name} в Google Maps`}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-800/70 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:border-sky-500/40 hover:bg-sky-500/15 hover:text-sky-300 transition"
          >
            <ExternalLink className="h-3 w-3 shrink-0" />
            <span>Google Maps</span>
          </a>

          {variant === 'catalog' && (
            <button
              type="button"
              disabled={isAdded}
              onClick={() => onAdd && onAdd(location)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isAdded
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                  : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 cursor-pointer'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Додано
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Додати
                </>
              )}
            </button>
          )}

          {variant === 'selected' && (
            <>
              <button
                type="button"
                disabled={isFirst}
                onClick={() => onMoveUp && onMoveUp(index)}
                title="Перемістити вгору"
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={() => onMoveDown && onMoveDown(index)}
                title="Перемістити вниз"
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onEdit && onEdit(location)}
                title="Редагувати точку"
                className="rounded-md p-1 text-zinc-400 hover:bg-sky-500/15 hover:text-sky-300 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRemove && onRemove(location.id)}
                title="Видалити з маршруту"
                className="rounded-md p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {variant === 'timeline' && (
            <span className="text-[11px] font-mono text-zinc-500">
              {Number(location.lat).toFixed(3)}, {Number(location.lng).toFixed(3)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
