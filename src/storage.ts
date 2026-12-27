import { createJSONStorage } from "zustand/middleware";

// Private browsing and full quotas must not interrupt a move.
export function browserStorage<T>() {
  return createJSONStorage<T>(() => ({
    getItem(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        return;
      }
    },
    removeItem(key) {
      try {
        localStorage.removeItem(key);
      } catch {
        return;
      }
    },
  }));
}
