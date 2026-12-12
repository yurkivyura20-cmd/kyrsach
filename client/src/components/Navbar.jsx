import React from 'react';
import { Compass, LayoutGrid, Map, FileSpreadsheet, Info } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'planner', path: '/planner', label: 'Планувальник', icon: Map },
  { id: 'trips', path: '/trips', label: 'Подорожі', icon: LayoutGrid },
  { id: 'report', path: '/report', label: 'Звіт / Друк', icon: FileSpreadsheet },
  { id: 'about', path: '/about', label: 'Про систему', icon: Info },
];

export default function Navbar({ activePage, onNavigate, currentTripName }) {
  return (
    <nav className="no-print rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-2.5 shadow-lg backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-zinc-950 shadow-md shadow-emerald-950/50">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-zinc-100 leading-tight">RouteOptima</div>
            <div className="text-[11px] text-zinc-400 truncate max-w-[200px]">
              {currentTripName ? `Активна: ${currentTripName}` : 'Планувальник подорожей'}
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
