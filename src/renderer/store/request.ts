import { create } from 'zustand';
import type { TabItem, ResponseData, Assertion, RequestItem } from '../../types';

interface RequestStore {
  tabs: TabItem[];
  activeTabId: string | null;

  openTab: (collectionId: string, requestId: string, request?: RequestItem) => void;
  closeTab: (tabId: string) => void;
  activateTab: (tabId: string) => void;
  updateTabRequest: (tabId: string, updates: Partial<RequestItem>) => void;
  setTabResponse: (tabId: string, response: ResponseData, assertions?: Assertion[]) => void;
  setTabDirty: (tabId: string, dirty: boolean) => void;
  setTabLoading: (tabId: string, loading: boolean) => void;
  getActiveTab: () => TabItem | undefined;
  closeOtherTabs: (tabId: string) => void;
  closeAllTabs: () => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export const useRequestStore = create<RequestStore>((set, get) => ({
  tabs: [],
  activeTabId: null,

  openTab: (collectionId: string, requestId: string) => {
    const existingTab = get().tabs.find(
      (t) => t.collectionId === collectionId && t.requestId === requestId
    );

    if (existingTab) {
      set({ activeTabId: existingTab.id });
      return;
    }

    const newTab: TabItem = {
      id: generateId(),
      collectionId,
      requestId,
      isDirty: false,
      loading: false,
    };

    set((state) => ({
      tabs: [...state.tabs, newTab],
      activeTabId: newTab.id,
    }));
  },

  closeTab: (tabId: string) => {
    set((state) => {
      const tabs = state.tabs.filter((t) => t.id !== tabId);
      let activeTabId = state.activeTabId;

      if (state.activeTabId === tabId) {
        const index = state.tabs.findIndex((t) => t.id === tabId);
        if (tabs.length > 0) {
          const newIndex = Math.min(index, tabs.length - 1);
          activeTabId = tabs[newIndex].id;
        } else {
          activeTabId = null;
        }
      }

      return { tabs, activeTabId };
    });
  },

  activateTab: (tabId: string) => {
    set({ activeTabId: tabId });
  },

  updateTabRequest: (tabId: string, updates: Partial<RequestItem>) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId ? { ...t, isDirty: true } : t
      ),
    }));
  },

  setTabResponse: (tabId: string, response: ResponseData, assertions?: Assertion[]) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId ? { ...t, response, assertions, loading: false } : t
      ),
    }));
  },

  setTabDirty: (tabId: string, dirty: boolean) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, isDirty: dirty } : t)),
    }));
  },

  setTabLoading: (tabId: string, loading: boolean) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, loading } : t)),
    }));
  },

  getActiveTab: () => {
    const { tabs, activeTabId } = get();
    return tabs.find((t) => t.id === activeTabId);
  },

  closeOtherTabs: (tabId: string) => {
    set((state) => ({
      tabs: state.tabs.filter((t) => t.id === tabId),
      activeTabId: tabId,
    }));
  },

  closeAllTabs: () => {
    set({ tabs: [], activeTabId: null });
  },
}));
