import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HistoryItem } from '../../types';

interface HistoryStore {
  history: HistoryItem[];
  showPanel: boolean;
  searchQuery: string;
  compareItems: string[];

  addHistory: (item: Omit<HistoryItem, 'id' | 'createdAt'>) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;
  setShowPanel: (show: boolean) => void;
  togglePanel: () => void;
  setSearchQuery: (query: string) => void;
  toggleCompareItem: (id: string) => void;
  clearCompareItems: () => void;
  getCompareItems: () => HistoryItem[];
  loadFromStore: (history: HistoryItem[]) => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export const useHistoryStore = create<HistoryStore>()(
  persist(
    (set, get) => ({
      history: [],
      showPanel: false,
      searchQuery: '',
      compareItems: [],

      addHistory: (item) => {
        const historyItem: HistoryItem = {
          ...item,
          id: generateId(),
          createdAt: Date.now(),
        };

        set((state) => ({
          history: [historyItem, ...state.history].slice(0, 100),
        }));

        try {
          window.electronAPI.storeSet('history', get().history);
        } catch (e) {
          console.error('Failed to save history:', e);
        }
      },

      removeHistory: (id) => {
        set((state) => ({
          history: state.history.filter((h) => h.id !== id),
          compareItems: state.compareItems.filter((i) => i !== id),
        }));
      },

      clearHistory: () => {
        set({ history: [], compareItems: [] });
        try {
          window.electronAPI.storeSet('history', []);
        } catch (e) {
          console.error('Failed to clear history:', e);
        }
      },

      setShowPanel: (show) => {
        set({ showPanel: show });
      },

      togglePanel: () => {
        set((state) => ({ showPanel: !state.showPanel }));
      },

      setSearchQuery: (query) => {
        set({ searchQuery: query });
      },

      toggleCompareItem: (id) => {
        set((state) => {
          const exists = state.compareItems.includes(id);
          let newCompareItems: string[];

          if (exists) {
            newCompareItems = state.compareItems.filter((i) => i !== id);
          } else {
            if (state.compareItems.length >= 2) {
              newCompareItems = [state.compareItems[1], id];
            } else {
              newCompareItems = [...state.compareItems, id];
            }
          }

          return { compareItems: newCompareItems };
        });
      },

      clearCompareItems: () => {
        set({ compareItems: [] });
      },

      getCompareItems: () => {
        const { history, compareItems } = get();
        return compareItems.map((id) => history.find((h) => h.id === id)).filter(Boolean) as HistoryItem[];
      },

      loadFromStore: (historyData: HistoryItem[]) => {
        set({ history: historyData });
      },
    }),
    {
      name: 'apidebug-history',
      partialize: (state) => ({ history: state.history }),
    }
  )
);
