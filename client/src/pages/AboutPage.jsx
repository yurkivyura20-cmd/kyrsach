import React from 'react';
import { Cpu, Layers, Globe, Route, CheckCircle2, ArrowRight } from 'lucide-react';

export default function AboutPage({ onNavigate }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Технічна довідка системи
            </div>
            <h1 className="mt-1 text-xl font-bold text-zinc-100">
              RouteOptima — Інтерактивний планувальник подорожей
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Веб-орієнтована інформаційна система побудови та оптимізації туристичних маршрутів.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer transition"
          >
            Перейти до планувальника
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              Архітектура та стек технологій
            </h2>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-400" />
                <span>
                  <strong>Frontend:</strong> React 18, Vite, Tailwind CSS (Flexbox/Grid),
                  Leaflet (`react-leaflet`), Lucide Icons.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-400" />
                <span>
                  <strong>Backend:</strong> Node.js + Express REST API з модульною структурою
                  (контролери, маршрути, сервіси).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-400" />
                <span>
                  <strong>Збереження даних:</strong> локальне файлове сховище JSON
                  (`trips.json`, `popularLocations.json`).
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-400" />
              Алгоритм оптимізації маршруту (TSP)
            </h2>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-sky-400" />
                <span>
                  <strong>Формула Гаверсина:</strong> обчислення геодезичної відстані між
                  координатами точок на сфері Землі.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-sky-400" />
                <span>
                  <strong>Nearest Neighbor + 2-opt:</strong> жадібна побудова початкового
                  маршруту з подальшим локальним покращенням для усунення перетинів.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-sky-400" />
                <span>
                  <strong>Розподіл по днях:</strong> автоматичне розбиття точок на дні
                  подорожі з урахуванням часу активності та переїздів.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Globe className="h-4 w-4 text-amber-400" />
              Інтеграція зовнішніх сервісів
            </h2>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              <li>• <strong>Nominatim (OpenStreetMap):</strong> геокодування міст та країн.</li>
              <li>• <strong>Overpass API:</strong> автоматичний підбір музеїв, парків, закладів харчування та готелів.</li>
              <li>• <strong>OSRM:</strong> побудова реальної геометрії маршруту по дорогах.</li>
              <li>• <strong>Google Maps:</strong> прямий перехід на сторінку обраної локації.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Route className="h-4 w-4 text-emerald-400" />
              Порядок роботи користувача
            </h2>
            <ol className="space-y-1 text-xs text-zinc-300 list-decimal list-inside">
              <li>Оберіть існуючу подорож або створіть нову на вкладці «Подорожі».</li>
              <li>Знайдіть місто у пошуку або додайте точки кліком по карті.</li>
              <li>Переглядайте локації та відкривайте їх у Google Maps.</li>
              <li>Натисніть «Оптимізувати маршрут» та перегляньте таймлайн.</li>
              <li>Сформуйте друкований звіт або експорт CSV/JSON у розділі «Звіт / Друк».</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
