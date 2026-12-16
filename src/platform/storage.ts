import 'expo-sqlite/localStorage/install';
import { createJSONStorage } from 'zustand/middleware';

/**
 * Persistent key-value storage for small stores. On iOS/Android this is SQLite-backed
 * (expo-sqlite's localStorage shim); on web it is the browser's localStorage.
 * Larger or relational data (session history, sync) will move to Drizzle + SQLite.
 */
export const kvStorage = createJSONStorage(() => localStorage);
