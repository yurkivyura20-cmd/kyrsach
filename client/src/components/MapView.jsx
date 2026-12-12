import React, { useEffect, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import { Moon, Sun, ExternalLink, MapPin, X, Clock, Wallet } from 'lucide-react';
import {
  getCategoryMeta,
  formatDuration,
  formatCurrency,
  getGoogleMapsUrl,
} from '../utils/formatters';

function createNumberedIcon(index, category, isFocused) {
  const { dotColor } = getCategoryMeta(category);
  const ring = isFocused
    ? 'box-shadow: 0 0 0 4px rgba(16,185,129,0.55); transform: scale(1.14);'
    : '';
  return L.divIcon({
    className: 'custom-numbered-marker',
    html: `<div style="
      width: 30px;
      height: 30px;
      border-radius: 9999px;
      background: ${dotColor};
      color: #09090b;
      font-weight: 800;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2.5px solid #18181b;
      box-shadow: 0 3px 10px rgba(0,0,0,0.6);
      ${ring}
    ">${index + 1}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

function createPreviewIcon(category) {
  const { dotColor } = getCategoryMeta(category);
  return L.divIcon({
    className: 'custom-preview-marker',
    html: `<div style="
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      background: ${dotColor};
      color: #09090b;
      font-weight: 800;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2.5px solid #ffffff;
      box-shadow: 0 0 0 4px rgba(56,189,248,0.45), 0 4px 12px rgba(0,0,0,0.6);
    ">★</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
}

function MapViewportController({ locations, focusedLocation, searchCenter }) {
  const map = useMap();

  useEffect(() => {
    if (focusedLocation) {
      map.flyTo([Number(focusedLocation.lat), Number(focusedLocation.lng)], 14, {
        duration: 0.6,
      });
    }
  }, [focusedLocation, map]);

  useEffect(() => {
    if (searchCenter) {
      map.flyTo([Number(searchCenter.lat), Number(searchCenter.lng)], 12, {
        duration: 0.8,
      });
    }
  }, [searchCenter, map]);

  useEffect(() => {
    if (!focusedLocation && !searchCenter && locations && locations.length > 0) {
      if (locations.length === 1) {
        map.setView([Number(locations[0].lat), Number(locations[0].lng)], 13);
      } else {
        const bounds = L.latLngBounds(
          locations.map((loc) => [Number(loc.lat), Number(loc.lng)])
        );
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
      }
    }
  }, [locations, focusedLocation, searchCenter, map]);

  return null;
}

export default function MapView({
  locations = [],
  routeCoordinates = [],
  focusedLocation = null,
  searchCenter = null,
  onMapClick,
  onSelectLocation,
  onClearFocus,
}) {
  const [darkMap, setDarkMap] = useState(true);
  const defaultCenter = [49.8419, 24.0315];
  const fallbackLine = locations.map((loc) => [Number(loc.lat), Number(loc.lng)]);
  const polylinePositions =
    routeCoordinates && routeCoordinates.length >= 2 ? routeCoordinates : fallbackLine;

  const isFocusedInRoute =
    focusedLocation &&
    locations.some(
      (loc) =>
        loc.id === focusedLocation.id ||
        (loc.sourceId && loc.sourceId === focusedLocation.id)
    );
  const showPreviewMarker =
    focusedLocation &&
    !isFocusedInRoute &&
    focusedLocation.lat !== undefined &&
    focusedLocation.lng !== undefined;

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-xl ${
        darkMap ? 'dark-map-tiles' : ''
      }`}
    >
      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler onMapClick={onMapClick} />
        <MapViewportController
          locations={locations}
          focusedLocation={focusedLocation}
          searchCenter={searchCenter}
        />

        {polylinePositions.length >= 2 && (
          <Polyline
            positions={polylinePositions}
            pathOptions={{
              color: '#10b981',
              weight: 4,
              opacity: 0.9,
            }}
          />
        )}

        {locations.map((loc, idx) => {
          const isFocused = focusedLocation && focusedLocation.id === loc.id;
          return (
            <Marker
              key={loc.id}
              position={[Number(loc.lat), Number(loc.lng)]}
              icon={createNumberedIcon(idx, loc.category, isFocused)}
              eventHandlers={{
                click: () => onSelectLocation && onSelectLocation(loc),
              }}
            >
              <Popup>
                <div className="min-w-[175px] space-y-1">
                  <div className="text-xs font-semibold text-emerald-400">
                    Точка #{idx + 1} · {getCategoryMeta(loc.category).label}
                  </div>
                  <div className="font-bold text-zinc-100 text-sm">{loc.name}</div>
                  <div className="text-xs text-zinc-400">
                    Час: {formatDuration(loc.duration)} · Вартість:{' '}
                    {Number(loc.cost) > 0 ? formatCurrency(loc.cost) : 'Безкоштовно'}
                  </div>
                  <a
                    href={getGoogleMapsUrl(loc)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-sky-400 hover:text-sky-300 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Сторінка в Google Maps
                  </a>
                </div>
              </Popup>
            </Marker>
          );
        })}
        {showPreviewMarker && (
          <Marker
            key={`preview-${focusedLocation.id || focusedLocation.name}`}
            position={[Number(focusedLocation.lat), Number(focusedLocation.lng)]}
            icon={createPreviewIcon(focusedLocation.category)}
          >
            <Popup>
              <div className="min-w-[175px] space-y-1">
                <div className="text-xs font-semibold text-sky-400">
                  Обрана локація · {getCategoryMeta(focusedLocation.category).label}
                </div>
                <div className="font-bold text-zinc-100 text-sm">{focusedLocation.name}</div>
                <div className="text-xs text-zinc-400">
                  Час: {formatDuration(focusedLocation.duration)} · Вартість:{' '}
                  {Number(focusedLocation.cost) > 0
                    ? formatCurrency(focusedLocation.cost)
                    : 'Безкоштовно'}
                </div>
                <a
                  href={getGoogleMapsUrl(focusedLocation)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-sky-400 hover:text-sky-300 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  Відкрити в Google Maps
                </a>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* Перемикач стилю карти (Темна / Стандартна OSM) */}
      <button
        type="button"
        onClick={() => setDarkMap((v) => !v)}
        title="Перемкнути тему карти"
        className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-200 shadow-lg backdrop-blur-md hover:bg-zinc-800 cursor-pointer"
      >
        {darkMap ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-400" />}
        {darkMap ? 'Світла карта' : 'Темна карта'}
      </button>

      {focusedLocation ? (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm z-[400] rounded-2xl border border-zinc-700/90 bg-zinc-900/95 p-3 shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>Обрана локація</span>
                {focusedLocation.city && (
                  <span className="text-zinc-400">· {focusedLocation.city}</span>
                )}
              </div>
              <h4 className="mt-0.5 truncate text-sm font-bold text-zinc-100">
                {focusedLocation.name}
              </h4>
              <div className="mt-1 flex items-center gap-3 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-zinc-500" />
                  {formatDuration(focusedLocation.duration)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wallet className="h-3 w-3 text-zinc-500" />
                  {Number(focusedLocation.cost) > 0
                    ? formatCurrency(focusedLocation.cost)
                    : 'Безкоштовно'}
                </span>
              </div>
            </div>
            {onClearFocus && (
              <button
                type="button"
                onClick={onClearFocus}
                title="Скинути вибір"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <a
            href={getGoogleMapsUrl(focusedLocation)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500/15 border border-sky-500/30 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 transition"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Відкрити локацію в Google Maps
          </a>
        </div>
      ) : (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-xl bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-300 shadow-lg backdrop-blur-md border border-zinc-800">
          Клікніть по карті, щоб додати нову точку, або оберіть локацію зі списку
        </div>
      )}
    </div>
  );
}
