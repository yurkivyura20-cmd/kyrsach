import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const TRIPS_FILE = path.join(DATA_DIR, 'trips.json');
const LOCATIONS_FILE = path.join(DATA_DIR, 'popularLocations.json');

/**
 * Гарантує існування JSON-файлу з початковими даними
 */
async function ensureFile(filePath, defaultContent = []) {
  try {
    await fs.access(filePath);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(defaultContent, null, 2), 'utf-8');
  }
}

export async function readTrips() {
  await ensureFile(TRIPS_FILE, []);
  const raw = await fs.readFile(TRIPS_FILE, 'utf-8');
  return JSON.parse(raw);
}

export async function writeTrips(trips) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(TRIPS_FILE, JSON.stringify(trips, null, 2), 'utf-8');
}

export async function readPopularLocations() {
  await ensureFile(LOCATIONS_FILE, []);
  const raw = await fs.readFile(LOCATIONS_FILE, 'utf-8');
  return JSON.parse(raw);
}
