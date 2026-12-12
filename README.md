# RouteOptima — Вебзастосунок для інтерактивного планування подорожей та оптимізації маршрутів

Full-stack вебзастосунок (React + Vite + Tailwind CSS + Express + OpenStreetMap/Leaflet), розроблений у межах курсової роботи.

## Архітектура проєкту

```text
travel-route-planner/
├── client/                     # Frontend (React + Vite + Tailwind CSS)
│   └── src/
│       ├── components/         # UI-компоненти (LocationCard, MapView, TripHeader, OptimizationSummary, LocationModal)
│       ├── pages/              # Сторінка планувальника (PlannerPage.jsx)
│       ├── services/           # API-клієнт, Nominatim пошук, OSRM маршрутизація
│       └── utils/              # Форматування бюджету, часу та категорій
├── server/                     # Backend (Node.js + Express)
│   ├── controllers/            # Контролери запитів (tripController.js)
│   ├── data/                   # Локальні JSON-сховища (trips.json, popularLocations.json)
│   ├── routes/                 # Маршрути API (tripRoutes.js)
│   └── services/               # Збереження даних та алгоритм оптимізації (routeOptimizer.js)
└── package.json                # Кореневі скрипти автоматизації (npm workspaces)
```

## Алгоритм оптимізації маршруту (`server/services/routeOptimizer.js`)

Для розв'язання задачі комівояжера (TSP) реалізовано триетапний алгоритм:
1. **Матриця відстаней $D_{ij}$** — обчислюється за формулою гаверсинуса між кожною парою географічних координат.
2. **Алгоритм найближчого сусіда (Nearest Neighbor)** — жадібна побудова початкового маршруту.
3. **Локальний пошук 2-opt** — ітеративне покращення маршруту шляхом інверсії підшляхів до досягнення локального мінімуму довжини.

## Інструкція запуску

1. **Встановлення залежностей** (у корені проєкту):
   ```bash
   npm install
   ```

2. **Режим розробки** (одночасний запуск Backend на `:5000` та Frontend на `:5173`):
   ```bash
   npm run dev
   ```

3. **Збірка та запуск у production-режимі** (Backend роздає зібраний фронтенд на `http://localhost:5000`):
   ```bash
   npm run build
   npm start
   ```
