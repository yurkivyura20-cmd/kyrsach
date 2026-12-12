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

export function getGoogleMapsUrl(location) {
  if (!location) return 'https://www.google.com/maps';
  if (location.googleMapsUrl) return location.googleMapsUrl;

  const name = (location.name || '').trim();
  const city = (location.city || '').trim();
  const hasCoords =
    location.lat !== undefined &&
    location.lat !== null &&
    location.lng !== undefined &&
    location.lng !== null &&
    !Number.isNaN(Number(location.lat)) &&
    !Number.isNaN(Number(location.lng));

  if (name && city) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${city}`)}`;
  }
  if (name && hasCoords) {
    const coords = `${Number(location.lat).toFixed(5)},${Number(location.lng).toFixed(5)}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${coords}`)}`;
  }
  if (name) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;
  }
  if (hasCoords) {
    return `https://www.google.com/maps/search/?api=1&query=${Number(location.lat).toFixed(6)},${Number(location.lng).toFixed(6)}`;
  }
  return 'https://www.google.com/maps';
}
