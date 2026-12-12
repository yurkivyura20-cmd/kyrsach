/**
 * Сервіс інтелектуального пошуку локацій та визначних місць (POI)
 * Використовує безкоштовні API OpenStreetMap:
 *  - Nominatim API для геокодування міста/запиту
 *  - Overpass API для пошуку музеїв, парків, ресторанів та готелів у радіусі міста
 *    з автоматичною класифікацією категорій.
 */

const discoveryCache = new Map();
const USER_AGENT = 'RouteOptimaTravelPlanner/1.0 (coursework-project)';

const COUNTRY_COST_MULTIPLIER = {
  ua: 1.0,
  md: 1.05,
  ge: 1.1,
  bg: 1.15,
  ro: 1.2,
  pl: 1.35,
  hu: 1.35,
  sk: 1.4,
  tr: 1.35,
  cz: 1.5,
  hr: 1.55,
  gr: 1.55,
  pt: 1.55,
  es: 1.75,
  it: 1.8,
  de: 2.0,
  at: 2.05,
  fr: 2.1,
  be: 2.05,
  nl: 2.1,
  fi: 2.2,
  ie: 2.2,
  gb: 2.35,
  se: 2.35,
  dk: 2.45,
  au: 2.4,
  ca: 2.35,
  jp: 2.2,
  us: 2.65,
  no: 2.75,
  ch: 2.85,
  is: 2.75,
};

const CUISINE_LABELS_UK = {
  ukrainian: 'українська кухня',
  italian: 'італійська кухня',
  pizza: 'піцерія',
  burger: 'бургери',
  sushi: 'суші',
  japanese: 'японська кухня',
  asian: 'азійська кухня',
  chinese: 'китайська кухня',
  georgian: 'грузинська кухня',
  french: 'французька кухня',
  american: 'американська кухня',
  mexican: 'мексиканська кухня',
  indian: 'індійська кухня',
  seafood: 'морепродукти',
  steak_house: 'стейк-хаус',
  coffee_shop: 'кавʼярня',
  bakery: 'пекарня',
  regional: 'локальна кухня',
  european: 'європейська кухня',
  mediterranean: 'середземноморська кухня',
  vegetarian: 'вегетаріанська кухня',
  vegan: 'веганська кухня',
};

function hashSeed(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRange(seed, min, max, step = 1) {
  if (max <= min) return min;
  const steps = Math.floor((max - min) / step) + 1;
  return min + (seed % steps) * step;
}

function roundCost(raw) {
  if (raw <= 0) return 0;
  if (raw < 200) return Math.round(raw / 10) * 10;
  if (raw < 1000) return Math.round(raw / 25) * 25;
  return Math.round(raw / 50) * 50;
}

function formatCuisineUk(cuisineRaw) {
  if (!cuisineRaw) return '';
  const first = cuisineRaw.split(';')[0].trim().toLowerCase();
  return CUISINE_LABELS_UK[first] || first.replace(/_/g, ' ');
}

function buildOsmDescription(label, tags, cityLabel) {
  const parts = [label];
  const cuisine = formatCuisineUk(tags.cuisine);
  if (cuisine) parts.push(cuisine);
  if (tags['addr:street']) {
    const addr = tags['addr:housenumber']
      ? `${tags['addr:street']}, ${tags['addr:housenumber']}`
      : tags['addr:street'];
    parts.push(addr);
  }
  if (tags.opening_hours && tags.opening_hours.length <= 28) {
    parts.push(`🕒 ${tags.opening_hours}`);
  }
  parts.push(cityLabel);
  return parts.join(' · ');
}

/**
 * Автоматичне визначення категорії, реалістичної тривалості та вартості на основі тегів OpenStreetMap
 */
function classifyOsmTags(tags = {}, seed = 0, countryCode = 'ua') {
  const mult = COUNTRY_COST_MULTIPLIER[(countryCode || '').toLowerCase()] || 1.45;
  const isFree = tags.fee === 'no';
  const isPaid = tags.fee === 'yes';

  if (
    tags.tourism === 'hotel' ||
    tags.tourism === 'hostel' ||
    tags.tourism === 'guest_house' ||
    tags.tourism === 'apartment'
  ) {
    let label = 'Готель';
    let durMin = 45;
    let durMax = 75;
    let costMin = 1600;
    let costMax = 2900;

    if (tags.tourism === 'hostel') {
      label = 'Хостел';
      durMin = 35;
      durMax = 55;
      costMin = 450;
      costMax = 750;
    } else if (tags.tourism === 'guest_house') {
      label = 'Гостьовий дім';
      durMin = 45;
      durMax = 65;
      costMin = 1050;
      costMax = 1650;
    } else if (tags.tourism === 'apartment') {
      label = 'Апартаменти';
      durMin = 40;
      durMax = 60;
      costMin = 1400;
      costMax = 2300;
    } else if (tags.stars) {
      const stars = parseInt(tags.stars, 10);
      if (stars >= 5) {
        label = 'Готель 5★';
        durMin = 60;
        durMax = 90;
        costMin = 4200;
        costMax = 6500;
      } else if (stars === 4) {
        label = 'Готель 4★';
        durMin = 55;
        durMax = 80;
        costMin = 2600;
        costMax = 3800;
      } else if (stars === 3) {
        label = 'Готель 3★';
        durMin = 45;
        durMax = 70;
        costMin = 1550;
        costMax = 2300;
      } else if (stars >= 1) {
        label = `Готель ${stars}★`;
        durMin = 40;
        durMax = 60;
        costMin = 900;
        costMax = 1450;
      }
    }

    return {
      category: 'готель',
      duration: seededRange(seed, durMin, durMax, 5),
      cost: roundCost(seededRange(seed >>> 3, costMin, costMax, 50) * mult),
      label,
    };
  }

  if (
    tags.amenity === 'restaurant' ||
    tags.amenity === 'cafe' ||
    tags.amenity === 'pub' ||
    tags.amenity === 'fast_food' ||
    tags.amenity === 'bar'
  ) {
    let label = 'Ресторан';
    let durMin = 60;
    let durMax = 95;
    let costMin = 430;
    let costMax = 780;

    if (tags.amenity === 'fast_food') {
      label = 'Швидке харчування';
      durMin = 25;
      durMax = 40;
      costMin = 170;
      costMax = 310;
    } else if (tags.amenity === 'cafe') {
      label = 'Кавʼярня';
      durMin = 35;
      durMax = 55;
      costMin = 150;
      costMax = 290;
    } else if (tags.amenity === 'pub' || tags.amenity === 'bar') {
      label = 'Паб / Бар';
      durMin = 60;
      durMax = 95;
      costMin = 380;
      costMax = 680;
    } else {
      const cuisine = (tags.cuisine || '').toLowerCase();
      if (/steak|seafood|sushi|japanese|french|fine_dining/.test(cuisine)) {
        durMin = 75;
        durMax = 105;
        costMin = 680;
        costMax = 1150;
      } else if (/pizza|burger|kebab|noodles|bistro/.test(cuisine)) {
        durMin = 50;
        durMax = 75;
        costMin = 320;
        costMax = 540;
      }
    }

    return {
      category: 'їжа',
      duration: seededRange(seed, durMin, durMax, 5),
      cost: roundCost(seededRange(seed >>> 3, costMin, costMax, 20) * mult),
      label,
    };
  }

  if (
    tags.leisure === 'park' ||
    tags.leisure === 'garden' ||
    tags.leisure === 'nature_reserve' ||
    tags.tourism === 'viewpoint' ||
    tags.natural === 'peak' ||
    tags.natural === 'water' ||
    tags.natural === 'beach'
  ) {
    let label = 'Парк / Прогулянка';
    let durMin = 60;
    let durMax = 110;
    let rawCost = isPaid ? seededRange(seed >>> 3, 80, 150, 10) : 0;

    if (tags.tourism === 'viewpoint') {
      label = 'Оглядовий майданчик';
      durMin = 25;
      durMax = 45;
      rawCost = isPaid ? seededRange(seed >>> 3, 70, 160, 10) : 0;
    } else if (tags.leisure === 'garden') {
      label = 'Сад / Сквер';
      durMin = 60;
      durMax = 100;
      rawCost = isPaid ? seededRange(seed >>> 3, 90, 180, 10) : 0;
    } else if (tags.leisure === 'nature_reserve') {
      label = 'Заповідник';
      durMin = 110;
      durMax = 170;
      rawCost = isPaid ? seededRange(seed >>> 3, 100, 220, 10) : 0;
    } else if (tags.natural === 'beach') {
      label = 'Пляж';
      durMin = 90;
      durMax = 150;
      rawCost = 0;
    }

    return {
      category: 'природа',
      duration: seededRange(seed, durMin, durMax, 5),
      cost: isFree ? 0 : roundCost(rawCost * mult),
      label,
    };
  }

  // Музеї, галереї, замки, пам'ятки
  if (tags.historic === 'monument' || tags.historic === 'memorial') {
    return {
      category: 'музей',
      duration: seededRange(seed, 20, 35, 5),
      cost: 0,
      label: 'Памʼятник / Меморіал',
    };
  }

  if (tags.historic === 'castle') {
    return {
      category: 'музей',
      duration: seededRange(seed, 85, 135, 5),
      cost: isFree ? 0 : roundCost(seededRange(seed >>> 3, 180, 420, 20) * mult),
      label: 'Замок / Фортеця',
    };
  }

  if (tags.tourism === 'gallery') {
    return {
      category: 'музей',
      duration: seededRange(seed, 50, 85, 5),
      cost: isFree ? 0 : roundCost(seededRange(seed >>> 3, 120, 280, 20) * mult),
      label: 'Художня галерея',
    };
  }

  if (tags.tourism === 'museum') {
    return {
      category: 'музей',
      duration: seededRange(seed, 75, 130, 5),
      cost: isFree ? 0 : roundCost(seededRange(seed >>> 3, 180, 460, 20) * mult),
      label: 'Музей',
    };
  }

  return {
    category: 'музей',
    duration: seededRange(seed, 45, 85, 5),
    cost: isFree ? 0 : seed % 3 === 0 ? 0 : roundCost(seededRange(seed >>> 3, 120, 320, 20) * mult),
    label: 'Визначна памʼятка',
  };
}

/**
 * Вибір найбільш зрозумілої назви (пріоритет: українська -> англійська -> локальна)
 */
function pickReadableName(tags = {}) {
  return tags['name:uk'] || tags['name:en'] || tags['int_name'] || tags.name || null;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Пошук міста та автоматичний підбір визначних місць у ньому
 */
export async function discoverPlacesByQuery(rawQuery) {
  const query = (rawQuery || '').trim();
  if (!query) {
    return { center: null, placeLabel: '', items: [] };
  }

  const cacheKey = query.toLowerCase();
  if (discoveryCache.has(cacheKey)) {
    return discoveryCache.get(cacheKey);
  }

  // 1. Геокодування запиту через Nominatim
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=uk,en&addressdetails=1&q=${encodeURIComponent(
    query
  )}`;
  const nomResults = await fetchJsonWithTimeout(
    nomUrl,
    { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
    6000
  );

  if (!Array.isArray(nomResults) || nomResults.length === 0) {
    return { center: null, placeLabel: '', items: [] };
  }

  const primary = nomResults[0];
  const center = {
    lat: parseFloat(primary.lat),
    lng: parseFloat(primary.lon),
  };
  const cityShortName = primary.display_name.split(',')[0].trim();
  const isCountryOrLargeRegion =
    primary.addresstype === 'country' ||
    (primary.class === 'boundary' && primary.type === 'administrative' && !primary.address?.city && !primary.address?.town);

  let targetCenter = center;
  let targetLabelName = cityShortName;

  if (isCountryOrLargeRegion && primary.address?.country_code) {
    try {
      const cityRows = await fetchJsonWithTimeout(
        `https://nominatim.openstreetmap.org/search?format=json&featuretype=city&limit=1&accept-language=uk,en&countrycodes=${encodeURIComponent(
          primary.address.country_code
        )}`,
        { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
        4000
      );
      if (Array.isArray(cityRows) && cityRows.length > 0) {
        targetCenter = {
          lat: parseFloat(cityRows[0].lat),
          lng: parseFloat(cityRows[0].lon),
        };
        targetLabelName = `${cityRows[0].display_name.split(',')[0].trim()}, ${cityShortName}`;
      }
    } catch {
      // ignore and use primary center
    }
  }

  const countryCode = primary.address?.country_code || 'ua';

  // 2. Запит до Overpass API (тільки node для високої швидкості) для підбору туристичних локацій
  let discoveredItems = [];
  try {
    const overpassQuery = `
      [out:json][timeout:8];
      (
        node["tourism"~"museum|attraction|gallery|viewpoint|hotel|hostel|guest_house|apartment"]["name"](around:10000,${targetCenter.lat},${targetCenter.lng});
        node["historic"~"castle|monument"]["name"](around:10000,${targetCenter.lat},${targetCenter.lng});
        node["leisure"~"park|garden"]["name"](around:10000,${targetCenter.lat},${targetCenter.lng});
        node["amenity"~"restaurant|cafe|pub|fast_food"]["name"](around:6000,${targetCenter.lat},${targetCenter.lng});
      );
      out 140;
    `;

    const overpassData = await fetchJsonWithTimeout(
      'https://overpass-api.de/api/interpreter',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': USER_AGENT,
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      },
      8500
    );

    const elements = overpassData?.elements || [];
    const seenNames = new Set();
    const categoryBuckets = { музей: [], природа: [], їжа: [], готель: [] };

    for (const el of elements) {
      const tags = el.tags || {};
      const name = pickReadableName(tags);
      if (!name || seenNames.has(name.toLowerCase())) continue;

      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat === undefined || lng === undefined) continue;

      seenNames.add(name.toLowerCase());
      const seed = hashSeed(`${el.id}-${name}`);
      const meta = classifyOsmTags(tags, seed, countryCode);

      if (categoryBuckets[meta.category].length < 10) {
        categoryBuckets[meta.category].push({
          id: `osm-${el.type}-${el.id}`,
          name,
          city: targetLabelName,
          category: meta.category,
          lat: Number(lat),
          lng: Number(lng),
          duration: meta.duration,
          cost: meta.cost,
          description: buildOsmDescription(meta.label, tags, targetLabelName),
        });
      }
    }

    // Чергуємо категорії, щоб користувач одразу бачив різноманітні місця
    const maxLen = Math.max(
      categoryBuckets['музей'].length,
      categoryBuckets['природа'].length,
      categoryBuckets['їжа'].length,
      categoryBuckets['готель'].length
    );
    for (let i = 0; i < maxLen; i++) {
      for (const cat of ['музей', 'природа', 'їжа', 'готель']) {
        if (categoryBuckets[cat][i]) {
          discoveredItems.push(categoryBuckets[cat][i]);
        }
      }
    }
  } catch {
    // Пошук по місту або цілій країні через Nominatim з обмеженням по boundingbox (viewbox + bounded=1)
    const bbox = primary.boundingbox; // [southLat, northLat, westLng, eastLng]
    const viewboxParam =
      Array.isArray(bbox) && bbox.length === 4
        ? `&viewbox=${bbox[2]},${bbox[1]},${bbox[3]},${bbox[0]}&bounded=1`
        : '';

    const catQueries = [
      { q: 'museum', tags: { tourism: 'museum' }, category: 'музей' },
      { q: 'castle', tags: { historic: 'castle' }, category: 'музей' },
      { q: 'park', tags: { leisure: 'park' }, category: 'природа' },
      { q: 'restaurant', tags: { amenity: 'restaurant' }, category: 'їжа' },
      { q: 'cafe', tags: { amenity: 'cafe' }, category: 'їжа' },
      { q: 'hotel', tags: { tourism: 'hotel' }, category: 'готель' },
    ];
    const fallbackResults = await Promise.allSettled(
      catQueries.map((cq) =>
        fetchJsonWithTimeout(
          `https://nominatim.openstreetmap.org/search?format=json&limit=15&accept-language=uk,en${viewboxParam}&q=${encodeURIComponent(
            viewboxParam ? cq.q : `${cq.q} ${cityShortName}`
          )}`,
          { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
          6000
        ).then((rows) => ({ cq, rows }))
      )
    );
    const seenFallback = new Set();
    const fallbackBuckets = { музей: [], природа: [], їжа: [], готель: [] };
    for (const res of fallbackResults) {
      if (res.status !== 'fulfilled') continue;
      const { cq, rows } = res.value;
      for (const item of rows || []) {
        const shortTitle = item.display_name.split(',')[0].trim();
        if (!shortTitle || seenFallback.has(shortTitle.toLowerCase())) continue;
        seenFallback.add(shortTitle.toLowerCase());
        const seed = hashSeed(`${item.place_id}-${shortTitle}`);
        const meta = classifyOsmTags(cq.tags, seed, countryCode);
        fallbackBuckets[cq.category].push({
          id: `nom-${item.place_id}`,
          name: shortTitle,
          city: item.display_name.split(',').slice(1, 2).join('').trim() || cityShortName,
          category: cq.category,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          duration: meta.duration,
          cost: meta.cost,
          description: `${meta.label} · ${item.display_name.split(',').slice(1, 3).join(',').trim() || cityShortName}`,
        });
      }
    }
    const maxFbLen = Math.max(
      fallbackBuckets['музей'].length,
      fallbackBuckets['природа'].length,
      fallbackBuckets['їжа'].length,
      fallbackBuckets['готель'].length
    );
    for (let i = 0; i < maxFbLen; i++) {
      for (const cat of ['музей', 'природа', 'їжа', 'готель']) {
        if (fallbackBuckets[cat][i]) {
          discoveredItems.push(fallbackBuckets[cat][i]);
        }
      }
    }
  }

  // Якщо Overpass повернув мало елементів, додаємо першу точку Nominatim
  if (discoveredItems.length === 0) {
    discoveredItems.push({
      id: `nom-${primary.place_id}`,
      name: cityShortName,
      city: cityShortName,
      category: 'музей',
      lat: center.lat,
      lng: center.lng,
      duration: 90,
      cost: 0,
      description: primary.display_name,
    });
  }

  const payload = {
    center: targetCenter,
    placeLabel: primary.display_name,
    items: discoveredItems,
  };

  discoveryCache.set(cacheKey, payload);
  return payload;
}
