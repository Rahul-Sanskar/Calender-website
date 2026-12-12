import { openDB, type IDBPDatabase } from 'idb';
import LZString from 'lz-string';
import type { PhotoCalendarProject } from '../calendar/types';
import { CURATED_ARTWORKS } from '../calendar/templates';

const NOTES_STORAGE_KEY = 'daypress_notes_v1';
const PREFS_STORAGE_KEY = 'daypress_prefs_v1';
const STAFF_STORAGE_KEY = 'daypress_staff_schedule_v1';

export type NotesMap = Record<string, string>; // key = YYYY-MM-DD

export function loadDayNotes(): NotesMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDayNotes(notes: NotesMap): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned: NotesMap = {};
    for (const [k, v] of Object.entries(notes)) {
      if (v && v.trim().length > 0) cleaned[k] = v;
    }
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore quota errors
  }
}

export function encodeNotesToHash(notes: NotesMap, year: number, month: number): string {
  const prefix = `${year}-${month < 10 ? `0${month}` : month}-`;
  const monthOnly: NotesMap = {};
  for (const [k, v] of Object.entries(notes)) {
    if (k.startsWith(prefix) && v.trim()) {
      monthOnly[k] = v.trim();
    }
  }
  const payload = JSON.stringify({ y: year, m: month, n: monthOnly });
  return LZString.compressToEncodedURIComponent(payload);
}

export function decodeNotesFromHash(
  encoded: string
): { year: number; month: number; notes: NotesMap } | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const data = JSON.parse(json);
    if (!data || typeof data.y !== 'number' || typeof data.m !== 'number') return null;
    return {
      year: data.y,
      month: data.m,
      notes: typeof data.n === 'object' && data.n ? data.n : {},
    };
  } catch {
    return null;
  }
}

export function loadUserPrefs<T extends Record<string, unknown>>(fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function saveUserPrefs<T extends Record<string, unknown>>(prefs: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadStaffData<T>(fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STAFF_STORAGE_KEY);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStaffData<T>(data: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/* ---------------- IndexedDB for Photo-Calendar Studio Projects ---------------- */

const DB_NAME = 'daypress_studio_db';
const STORE_NAME = 'photo_projects';

async function getStudioDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
}

export function createDefaultPhotoProject(year = new Date().getFullYear()): PhotoCalendarProject {
  const months: PhotoCalendarProject['months'] = {};
  for (let m = 1; m <= 12; m++) {
    const art = CURATED_ARTWORKS[(m - 1) % CURATED_ARTWORKS.length];
    months[m] = {
      month: m,
      imageDataUrl: null,
      presetArtworkId: art.id,
      caption: art.caption,
      focalX: 50,
      focalY: 50,
      zoom: 1,
      filter: 'natural',
      naturalWidth: 1600,
      naturalHeight: 1100,
    };
  }
  return {
    id: 'default-photo-project',
    title: `${year} Collector's Wall Calendar`,
    subtitle: 'Crafted locally with Daypress Studio',
    year,
    theme: 'gallery-minimal',
    paperSize: 'letter',
    orientation: 'portrait',
    weekStartsOn: 'sunday',
    holidayCountry: 'US',
    accent: 'ink',
    showBleedGuides: false,
    months,
    milestones: [
      { id: 'ms-1', month: 1, day: 1, label: 'New Year', color: 'vermilion' },
    ],
    updatedAt: Date.now(),
  };
}

export async function loadPhotoProject(
  id = 'default-photo-project'
): Promise<PhotoCalendarProject | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return null;
  try {
    const db = await getStudioDb();
    const record = await db.get(STORE_NAME, id);
    return (record as PhotoCalendarProject) ?? null;
  } catch {
    return null;
  }
}

export async function savePhotoProject(project: PhotoCalendarProject): Promise<void> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return;
  try {
    const db = await getStudioDb();
    await db.put(STORE_NAME, { ...project, updatedAt: Date.now() });
  } catch {
    // ignore storage errors
  }
}
