export const CATEGORIES = [
  {
    value: 'музей',
    label: 'Музей',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotColor: '#f59e0b',
  },
  {
    value: 'їжа',
    label: 'Їжа',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    dotColor: '#f97316',
  },
  {
    value: 'природа',
    label: 'Природа',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotColor: '#10b981',
  },
  {
    value: 'готель',
    label: 'Готель',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotColor: '#0ea5e9',
  },
];

export function getCategoryMeta(category) {
  return (
    CATEGORIES.find((c) => c.value === category) || {
      value: category || 'інше',
      label: category || 'Інше',
      badgeClass: 'bg-zinc-800 text-zinc-300 border-zinc-700',
      dotColor: '#71717a',
    }
  );
}

export function formatDuration(minutes) {
  const mins = Number(minutes) || 0;
  if (mins < 60) return `${mins} хв`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours} год ${rem} хв` : `${hours} год`;
}

export function formatCurrency(amount) {
  const val = Number(amount) || 0;
  return `${val.toLocaleString('uk-UA')} грн`;
}

export function calculateTotalCost(locations = []) {
  return locations.reduce((sum, loc) => sum + (Number(loc.cost) || 0), 0);
}

export function calculateTotalDuration(locations = []) {
  return locations.reduce((sum, loc) => sum + (Number(loc.duration) || 0), 0);
}
