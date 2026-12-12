import React, { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import {
  fetchTrips,
  createTrip,
  updateTrip,
  deleteTrip,
} from './services/api';
import {
  loadLocalTrips,
  saveLocalTrips,
  markTripDeletedLocally,
  mergeTrips,
} from './utils/tripStorage';
import Navbar from './components/Navbar';
import PlannerPage from './pages/PlannerPage';
import TripsPage from './pages/TripsPage';
import ReportPage from './pages/ReportPage';
import AboutPage from './pages/AboutPage';

const PATH_TO_PAGE = {
  '/': 'planner',
  '/planner': 'planner',
  '/trips': 'trips',
  '/report': 'report',
  '/about': 'about',
};

const PAGE_TO_PATH = {
  planner: '/planner',
  trips: '/trips',
  report: '/report',
  about: '/about',
};

function getInitialPage() {
  return PATH_TO_PAGE[window.location.pathname] || 'planner';
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [trips, setTrips] = useState([]);
  const [currentTripId, setCurrentTripId] = useState(null);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const currentTrip = trips.find((t) => t.id === currentTripId) || null;

  useEffect(() => {
    const onPopState = () => {
      setActivePage(getInitialPage());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    async function init() {
      const localTrips = loadLocalTrips();
      try {
        const serverTrips = await fetchTrips();
        const merged = mergeTrips(localTrips, serverTrips);
        setTrips(merged);
        saveLocalTrips(merged);

        const params = new URLSearchParams(window.location.search);
        const sharedTripId = params.get('trip');
        const matched = sharedTripId && merged.find((t) => t.id === sharedTripId);

        if (matched) {
          setCurrentTripId(matched.id);
        } else if (merged.length > 0) {
          setCurrentTripId(merged[0].id);
        }
      } catch (err) {
        if (localTrips && localTrips.length > 0) {
          setTrips(localTrips);
          const params = new URLSearchParams(window.location.search);
          const sharedTripId = params.get('trip');
          const matched = sharedTripId && localTrips.find((t) => t.id === sharedTripId);
          setCurrentTripId(matched ? matched.id : localTrips[0].id);
        } else {
          setErrorMsg(err.message || 'Помилка завантаження даних із сервера');
        }
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleNavigate = useCallback((pageId) => {
    setActivePage(pageId);
    const targetPath = PAGE_TO_PATH[pageId] || '/planner';
    const url = new URL(window.location.href);
    url.pathname = targetPath;
    window.history.pushState({}, '', url.toString());
  }, []);

  const handleSelectTrip = useCallback((tripId) => {
    setCurrentTripId(tripId);
    setOptimizationResult(null);
    const url = new URL(window.location.href);
    url.searchParams.set('trip', tripId);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const handleCreateTrip = useCallback(
    async (tripData) => {
      try {
        const created = await createTrip(tripData);
        setTrips((prev) => {
          const next = [created, ...prev];
          saveLocalTrips(next);
          return next;
        });
        handleSelectTrip(created.id);
      } catch {
        // Fallback: зберігаємо локально, якщо сервер тимчасово недоступний
        const now = new Date().toISOString();
        const localCreated = {
          id: `trip-${Date.now()}`,
          name: tripData.name,
          startDate: tripData.startDate || '',
          endDate: tripData.endDate || '',
          budgetLimit: Number(tripData.budgetLimit) || 0,
          locations: Array.isArray(tripData.locations) ? tripData.locations : [],
          createdAt: now,
          updatedAt: now,
        };
        setTrips((prev) => {
          const next = [localCreated, ...prev];
          saveLocalTrips(next);
          return next;
        });
        handleSelectTrip(localCreated.id);
      }
    },
    [handleSelectTrip]
  );

  const handleUpdateTripMeta = useCallback(
    async (meta) => {
      if (!currentTrip) return;
      const optimistic = {
        ...currentTrip,
        ...meta,
        updatedAt: new Date().toISOString(),
      };
      setTrips((prev) => {
        const next = prev.map((t) => (t.id === currentTrip.id ? optimistic : t));
        saveLocalTrips(next);
        return next;
      });
      try {
        const updated = await updateTrip(currentTrip.id, meta);
        setTrips((prev) => {
          const next = prev.map((t) => (t.id === updated.id ? updated : t));
          saveLocalTrips(next);
          return next;
        });
      } catch {
        // Локальна копія вже збережена в localStorage
      }
    },
    [currentTrip]
  );

  const handleDeleteTrip = useCallback(
    async (id) => {
      markTripDeletedLocally(id);
      setTrips((prev) => {
        const remaining = prev.filter((t) => t.id !== id);
        saveLocalTrips(remaining);
        if (currentTripId === id) {
          setCurrentTripId(remaining[0]?.id || null);
          setOptimizationResult(null);
        }
        return remaining;
      });
      try {
        await deleteTrip(id);
      } catch {
        // Вже видалено локально
      }
    },
    [currentTripId]
  );

  const handlePersistLocations = useCallback(
    async (newLocations) => {
      if (!currentTrip) return;
      const optimistic = {
        ...currentTrip,
        locations: newLocations,
        updatedAt: new Date().toISOString(),
      };
      setTrips((prev) => {
        const next = prev.map((t) => (t.id === currentTrip.id ? optimistic : t));
        saveLocalTrips(next);
        return next;
      });
      try {
        const updated = await updateTrip(currentTrip.id, { locations: newLocations });
        setTrips((prev) => {
          const next = prev.map((t) => (t.id === updated.id ? updated : t));
          saveLocalTrips(next);
          return next;
        });
      } catch {
        // Локальна копія вже збережена в localStorage
      }
    },
    [currentTrip]
  );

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
        <Navbar
          activePage={activePage}
          onNavigate={handleNavigate}
          currentTripName={currentTrip?.name}
        />

        {errorMsg && (
          <div className="no-print rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300 flex items-center justify-between">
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

        {activePage === 'planner' && (
          <PlannerPage
            trips={trips}
            currentTrip={currentTrip}
            optimizationResult={optimizationResult}
            setOptimizationResult={setOptimizationResult}
            onSelectTrip={handleSelectTrip}
            onCreateTrip={handleCreateTrip}
            onUpdateTripMeta={handleUpdateTripMeta}
            onDeleteTrip={handleDeleteTrip}
            onPersistLocations={handlePersistLocations}
            setErrorMsg={setErrorMsg}
          />
        )}

        {activePage === 'trips' && (
          <TripsPage
            trips={trips}
            currentTripId={currentTripId}
            onSelectTrip={handleSelectTrip}
            onCreateTrip={handleCreateTrip}
            onDeleteTrip={handleDeleteTrip}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'report' && (
          <ReportPage
            trip={currentTrip}
            optimizationResult={optimizationResult}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'about' && <AboutPage onNavigate={handleNavigate} />}
      </div>
    </div>
  );
}
