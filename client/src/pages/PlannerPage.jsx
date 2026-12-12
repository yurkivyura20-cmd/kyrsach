import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Sparkles,
  ListChecks,
  Compass,
  CalendarClock,
  Loader2,
  Globe,
  X,
} from 'lucide-react';
import {
  fetchTrips,
  createTrip,
  updateTrip,
  deleteTrip,
  optimizeTripRoute,
  fetchPopularLocations,
  discoverLocations,
  fetchOsrmRouteGeometry,
} from '../services/api';
import { CATEGORIES, formatDuration } from '../utils/formatters';
import TripHeader from '../components/TripHeader';
import LocationCard from '../components/LocationCard';
import MapView from '../components/MapView';
import OptimizationSummary from '../components/OptimizationSummary';
import LocationModal from '../components/LocationModal';

export default function PlannerPage() {
  const [trips, setTrips] = useState([]);
  const [currentTripId, setCurrentTripId] = useState(null);
  const [popularLocations, setPopularLocations] = useState([]);
  const [activeTab, setActiveTab] = useState('selected'); // 'selected' | 'catalog' | 'timeline'

  // Стан розумного пошуку місць по місту (Nominatim + Overpass)
  const [searchQuery, setSearchQuery] = useState('');
  const [discoveredData, setDiscoveredData] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchCenter, setSearchCenter] = useState(null);

  // Стан фільтра каталогу
  const [catalogFilter, setCatalogFilter] = useState('all');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Стан оптимізації та карти
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [routeGeometry, setRouteGeometry] = useState([]);
  const [focusedLocation, setFocusedLocation] = useState(null);

  // Модальне вікно додавання/редагування точки
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialData, setModalInitialData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const currentTrip = trips.find((t) => t.id === currentTripId) || null;
  const locations = currentTrip?.locations || [];

  // Початкове завантаження подорожей (із підтримкою ?trip=id у URL) та каталогу
  useEffect(() => {
    async function init() {
      try {
        const [tripsData, popularData] = await Promise.all([
          fetchTrips(),
          fetchPopularLocations(),
        ]);
        setTrips(tripsData);

        const params = new URLSearchParams(window.location.search);
        const sharedTripId = params.get('trip');
        const matched = sharedTripId && tripsData.find((t) => t.id === sharedTripId);

        if (matched) {
          setCurrentTripId(matched.id);
        } else if (tripsData.length > 0) {
          setCurrentTripId(tripsData[0].id);
        }
        setPopularLocations(popularData);
      } catch (err) {
        setErrorMsg(err.message || 'Помилка завантаження даних із сервера');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Оновлення лінії маршруту (OSRM з fallback) при зміні точок
  useEffect(() => {
    let cancelled = false;
    async function loadGeometry() {
      if (locations.length < 2) {
        setRouteGeometry([]);
        return;
      }
      const geom = await fetchOsrmRouteGeometry(locations);
      if (!cancelled) {
        setRouteGeometry(geom);
      }
    }
    loadGeometry();
    return () => {
      cancelled = true;
    };
  }, [locations]);

  const persistLocations = useCallback(
    async (newLocations) => {
      if (!currentTrip) return;
      const updated = await updateTrip(currentTrip.id, { locations: newLocations });
      setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    },
    [currentTrip]
  );

  const handleSelectTrip = (tripId) => {
    setCurrentTripId(tripId);
    setOptimizationResult(null);
    setFocusedLocation(null);
    setActiveTab('selected');
    const url = new URL(window.location.href);
    url.searchParams.set('trip', tripId);
    window.history.replaceState({}, '', url.toString());
  };

  const handleCreateTrip = async (tripData) => {
    try {
      const created = await createTrip(tripData);
      setTrips((prev) => [created, ...prev]);
      handleSelectTrip(created.id);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleUpdateTripMeta = async (meta) => {
    if (!currentTrip) return;
    try {
      const updated = await updateTrip(currentTrip.id, meta);
      setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteTrip = async (id) => {
    try {
      await deleteTrip(id);
      const remaining = trips.filter((t) => t.id !== id);
      setTrips(remaining);
      setCurrentTripId(remaining[0]?.id || null);
      setOptimizationResult(null);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleAddFromCatalog = async (popLoc) => {
    const newPoint = {
      id: `loc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sourceId: popLoc.id,
      name: popLoc.name,
      city: popLoc.city,
      category: popLoc.category,
      lat: popLoc.lat,
      lng: popLoc.lng,
      duration: popLoc.duration,
      cost: popLoc.cost,
    };
    await persistLocations([...locations, newPoint]);
    setFocusedLocation(newPoint);
  };

  const handleRemoveLocation = async (locId) => {
    await persistLocations(locations.filter((l) => l.id !== locId));
    if (focusedLocation?.id === locId) setFocusedLocation(null);
  };

  const handleMoveLocation = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= locations.length) return;
    const copy = [...locations];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    await persistLocations(copy);
  };

  const handleMapClick = ({ lat, lng }) => {
    setModalInitialData({ lat, lng, category: 'музей', duration: 60, cost: 0 });
    setModalOpen(true);
  };

  const handleEditLocation = (loc) => {
    setModalInitialData(loc);
    setModalOpen(true);
  };

  const handleSaveModal = async (savedLoc) => {
    const exists = locations.some((l) => l.id === savedLoc.id);
    const nextLocations = exists
      ? locations.map((l) => (l.id === savedLoc.id ? savedLoc : l))
      : [...locations, savedLoc];
    await persistLocations(nextLocations);
    setFocusedLocation(savedLoc);
    setModalOpen(false);
    setModalInitialData(null);
  };

  // Розумний пошук міста/країни з автопідбором визначних місць і категорій
  const runSmartSearch = async (rawQuery) => {
    const trimmed = (rawQuery || '').trim();
    if (!trimmed) return;
    setSearchQuery(trimmed);
    setIsSearching(true);
    setErrorMsg('');
    try {
      const data = await discoverLocations(trimmed);
      setDiscoveredData(data);
      if (data.center) {
        setSearchCenter(data.center);
        setFocusedLocation(null);
      }
      setActiveTab('catalog');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSmartSearch = async (e) => {
    e.preventDefault();
    await runSmartSearch(searchQuery);
  };

  // Головна кнопка «Оптимізувати маршрут»
  const handleOptimizeRoute = async () => {
    if (locations.length < 2) return;
    setIsOptimizing(true);
    setErrorMsg('');
    try {
      const result = await optimizeTripRoute(
        locations,
        currentTrip?.startDate,
        currentTrip?.endDate
      );
      setOptimizationResult(result);
      await persistLocations(result.optimizedPoints);
      setActiveTab('timeline');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsOptimizing(false);
    }
  };

  const activeCatalogList = discoveredData?.items?.length
    ? discoveredData.items
    : popularLocations;

  const filteredCatalog = activeCatalogList.filter((item) => {
    const matchesCat = catalogFilter === 'all' || item.category === catalogFilter;
    const q = catalogSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.city && item.city.toLowerCase().includes(q)) ||
      (item.description && item.description.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="flex items-center gap-2 text-zinc-300 font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
          Завантаження планувальника подорожей...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-3 sm:p-5 text-zinc-100">
      <div className="mx-auto max-w-[1440px] flex flex-col gap-4">
        <TripHeader
          trips={trips}
          currentTrip={currentTrip}
          onSelectTrip={handleSelectTrip}
          onCreateTrip={handleCreateTrip}
          onUpdateTripMeta={handleUpdateTripMeta}
          onDeleteTrip={handleDeleteTrip}
        />

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Закрити
            </button>
          </div>
        )}

        {/* Основна адаптивна сітка (CSS Grid + Flexbox) */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Ліва панель: керування локаціями, каталог, таймлайн */}
          <section className="lg:col-span-5 flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900/75 shadow-xl overflow-hidden backdrop-blur-md">
            {/* Вкладки */}
            <div className="grid grid-cols-3 border-b border-zinc-800 bg-zinc-950/60 p-1.5 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('selected')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'selected'
                    ? 'bg-zinc-800 text-emerald-400 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <ListChecks className="h-4 w-4" />
                Маршрут ({locations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'bg-zinc-800 text-emerald-400 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Compass className="h-4 w-4" />
                Пошук / Каталог
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('timeline')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'timeline'
                    ? 'bg-zinc-800 text-emerald-400 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <CalendarClock className="h-4 w-4" />
                Таймлайн
              </button>
            </div>

            {/* Розумний пошук міста (наприклад: Стокгольм, Прага, Париж) */}
            <div className="border-b border-zinc-800 p-3 bg-zinc-900/90">
              <form onSubmit={handleSmartSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Введіть місто (напр. Стокгольм, Прага)..."
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer transition"
                >
                  {isSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Globe className="h-3.5 w-3.5" />
                  )}
                  {isSearching ? 'Шукаю...' : 'Підібрати'}
                </button>
              </form>
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Пошук автоматично знайде музеї, парки, заклади та готелі обраного міста.
              </p>
            </div>

            {/* Вміст активної вкладки */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 max-h-[540px]">
              {/* МІСЦЕ 2: Список обраних локацій поточної подорожі */}
              {activeTab === 'selected' && (
                <>
                  {locations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center text-sm text-zinc-400">
                      Маршрут порожній. Введіть місто в пошук вище, клікніть по карті або
                      оберіть локації в каталозі.
                    </div>
                  ) : (
                    locations.map((loc, idx) => (
                      <LocationCard
                        key={loc.id}
                        location={loc}
                        variant="selected"
                        index={idx}
                        isFirst={idx === 0}
                        isLast={idx === locations.length - 1}
                        isActive={focusedLocation?.id === loc.id}
                        onFocus={setFocusedLocation}
                        onEdit={handleEditLocation}
                        onRemove={handleRemoveLocation}
                        onMoveUp={(i) => handleMoveLocation(i, -1)}
                        onMoveDown={(i) => handleMoveLocation(i, 1)}
                      />
                    ))
                  )}
                </>
              )}

              {/* МІСЦЕ 1: Каталог популярних та автоматично підібраних місць */}
              {activeTab === 'catalog' && (
                <div className="space-y-3">
                  {discoveredData && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                      <span className="truncate">
                        Підібрано для: <strong className="text-emerald-200">{discoveredData.placeLabel}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscoveredData(null);
                          setSearchCenter(null);
                        }}
                        title="Повернутися до базового каталогу"
                        className="shrink-0 rounded-md p-0.5 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCatalogFilter('all')}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                        catalogFilter === 'all'
                          ? 'bg-emerald-500 text-zinc-950 font-bold'
                          : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      Усі ({activeCatalogList.length})
                    </button>
                    {CATEGORIES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setCatalogFilter(c.value)}
                        className={`rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                          catalogFilter === c.value
                            ? 'bg-emerald-500 text-zinc-950 font-bold'
                            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && filteredCatalog.length === 0 && catalogSearch.trim().length >= 2) {
                        e.preventDefault();
                        const q = catalogSearch.trim();
                        setCatalogSearch('');
                        runSmartSearch(q);
                      }
                    }}
                    placeholder={
                      discoveredData
                        ? 'Фільтр серед знайдених місць (назва або опис)...'
                        : 'Фільтр у каталозі за назвою або містом...'
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />

                  <div className="space-y-2.5">
                    {filteredCatalog.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500 space-y-2.5">
                        <p>У поточному списку локацій не знайдено.</p>
                        {catalogSearch.trim().length >= 2 && (
                          <button
                            type="button"
                            disabled={isSearching}
                            onClick={() => {
                              const q = catalogSearch.trim();
                              setCatalogSearch('');
                              runSmartSearch(q);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer transition"
                          >
                            <Globe className="h-3.5 w-3.5" />
                            Шукати «{catalogSearch.trim()}» по світу (OpenStreetMap)
                          </button>
                        )}
                      </div>
                    ) : (
                      filteredCatalog.map((pop) => {
                        const alreadyAdded = locations.some(
                          (l) => l.sourceId === pop.id || l.name === pop.name
                        );
                        return (
                          <LocationCard
                            key={pop.id}
                            location={pop}
                            variant="catalog"
                            isAdded={alreadyAdded}
                            isActive={focusedLocation?.id === pop.id}
                            onAdd={handleAddFromCatalog}
                            onFocus={setFocusedLocation}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* МІСЦЕ 3: Фінальний оптимізований маршрут (таймлайн) по днях */}
              {activeTab === 'timeline' && (
                <div className="space-y-4">
                  {!optimizationResult ? (
                    <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center text-sm text-zinc-400">
                      Натисніть кнопку <strong className="text-zinc-200">«Оптимізувати маршрут»</strong> нижче, щоб
                      побудувати оптимальний розклад по днях та побачити економію часу і
                      відстані.
                    </div>
                  ) : (
                    optimizationResult.days.map((day) => (
                      <div key={day.dayNumber} className="space-y-2.5">
                        <div className="flex items-center justify-between rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-zinc-100">
                          <span className="text-xs font-bold uppercase tracking-wide text-emerald-400">
                            День {day.dayNumber}
                          </span>
                          <span className="text-xs text-zinc-400">
                            Активність: {formatDuration(day.totalMinutes)}
                          </span>
                        </div>

                        <div className="space-y-2 pl-2.5 border-l-2 border-emerald-500/40">
                          {day.items.map((item, idx) => (
                            <LocationCard
                              key={`${item.id}-${idx}`}
                              location={item}
                              variant="timeline"
                              index={idx}
                              isActive={focusedLocation?.id === item.id}
                              onFocus={setFocusedLocation}
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Нижня кнопка оптимізації */}
            <div className="border-t border-zinc-800 bg-zinc-950/70 p-3.5">
              <button
                type="button"
                disabled={locations.length < 2 || isOptimizing}
                onClick={handleOptimizeRoute}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-950/40 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition"
              >
                {isOptimizing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Оптимізація маршруту...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Оптимізувати маршрут
                  </>
                )}
              </button>
              {locations.length < 2 && (
                <p className="mt-1.5 text-center text-[11px] text-zinc-500">
                  Додайте щонайменше 2 точки для запуску алгоритму TSP
                </p>
              )}
            </div>
          </section>

          {/* Права панель: Карта + Результат оптимізації */}
          <section className="lg:col-span-7 flex flex-col gap-3">
            {optimizationResult && (
              <OptimizationSummary metrics={optimizationResult.metrics} />
            )}

            <div className="h-[460px] lg:h-full lg:min-h-[600px]">
              <MapView
                locations={locations}
                routeCoordinates={routeGeometry}
                focusedLocation={focusedLocation}
                searchCenter={searchCenter}
                onMapClick={handleMapClick}
                onSelectLocation={setFocusedLocation}
                onClearFocus={() => setFocusedLocation(null)}
              />
            </div>
          </section>
        </main>
      </div>

      <LocationModal
        isOpen={modalOpen}
        initialData={modalInitialData}
        onClose={() => {
          setModalOpen(false);
          setModalInitialData(null);
        }}
        onSave={handleSaveModal}
      />
    </div>
  );
}
