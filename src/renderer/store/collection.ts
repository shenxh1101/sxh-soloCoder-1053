import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Collection, RequestItem, FolderItem, CollectionItem } from '../../types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

function findItemById(items: CollectionItem[], id: string): CollectionItem | null {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.type === 'folder') {
      const found = findItemById(item.children, id);
      if (found) return found;
    }
  }
  return null;
}

function removeItemById(items: CollectionItem[], id: string): CollectionItem[] {
  return items.filter((item) => {
    if (item.id === id) return false;
    if (item.type === 'folder') {
      item.children = removeItemById(item.children, id);
    }
    return true;
  });
}

function updateItemInTree(items: CollectionItem[], id: string, updates: Partial<CollectionItem>): CollectionItem[] {
  return items.map((item) => {
    if (item.id === id) {
      if (item.type === 'request') {
        return { ...item, ...updates, type: 'request' as const } as RequestItem;
      } else {
        return { ...item, ...updates, type: 'folder' as const } as FolderItem;
      }
    }
    if (item.type === 'folder') {
      return { ...item, children: updateItemInTree(item.children, id, updates) } as FolderItem;
    }
    return item;
  });
}

interface CollectionStore {
  collections: Collection[];
  activeCollectionId: string | null;
  selectedRequestId: string | null;
  contextMenu: { x: number; y: number; itemId: string; itemType: 'collection' | 'folder' | 'request' } | null;

  createCollection: (name: string) => void;
  deleteCollection: (id: string) => void;
  renameCollection: (id: string, name: string) => void;
  setActiveCollection: (id: string | null) => void;
  setSelectedRequestId: (id: string | null) => void;

  addRequest: (collectionId: string, parentId: string | null, request: Partial<RequestItem>) => string;
  updateRequest: (collectionId: string, requestId: string, updates: Partial<RequestItem>) => void;
  deleteRequest: (collectionId: string, requestId: string) => void;
  getRequestById: (requestId: string, collectionId?: string) => (RequestItem & { collectionId: string }) | null;

  addFolder: (collectionId: string, parentId: string | null, name: string) => void;
  toggleFolder: (collectionId: string, folderId: string) => void;
  renameItem: (collectionId: string, itemId: string, name: string) => void;
  deleteItem: (collectionId: string, itemId: string) => void;

  setContextMenu: (menu: { x: number; y: number; itemId: string; itemType: 'collection' | 'folder' | 'request' } | null) => void;

  exportCollection: (id: string) => Promise<void>;
  importCollection: () => Promise<void>;
  loadFromStore: (collections: Collection[]) => void;
  closeContextMenu: () => void;
  getCollectionById: (id: string) => Collection | null;
  getFolderById: (folderId: string) => (FolderItem & { collectionId: string }) | null;
}

const getInitialCollections = (): Collection[] => {
  const now = Date.now();
  const sampleCollection: Collection = {
    id: generateId(),
    name: '示例集合',
    createdAt: now,
    updatedAt: now,
    items: [
      {
        id: generateId(),
        name: '获取用户列表',
        type: 'request',
        method: 'GET',
        url: 'https://jsonplaceholder.typicode.com/users',
        params: [],
        headers: [],
        body: { type: 'none' },
        assertions: [],
        parentId: null,
      },
      {
        id: generateId(),
        name: '创建用户',
        type: 'request',
        method: 'POST',
        url: 'https://jsonplaceholder.typicode.com/users',
        params: [],
        headers: [{ id: generateId(), key: 'Content-Type', value: 'application/json', enabled: true }],
        body: {
          type: 'raw',
          rawType: 'json',
          raw: '{\n  "name": "John Doe",\n  "email": "john@example.com"\n}',
        },
        assertions: [],
        parentId: null,
      },
    ],
  };
  return [sampleCollection];
};

export const useCollectionStore = create<CollectionStore>()(
  persist(
    (set, get) => ({
      collections: getInitialCollections(),
      activeCollectionId: null,
      selectedRequestId: null,
      contextMenu: null,

      createCollection: (name: string) => {
        const newCollection: Collection = {
          id: generateId(),
          name,
          items: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((state) => ({
          collections: [...state.collections, newCollection],
          activeCollectionId: newCollection.id,
        }));
      },

      deleteCollection: (id: string) => {
        set((state) => ({
          collections: state.collections.filter((c) => c.id !== id),
          activeCollectionId: state.activeCollectionId === id ? null : state.activeCollectionId,
        }));
      },

      renameCollection: (id: string, name: string) => {
        set((state) => ({
          collections: state.collections.map((c) =>
            c.id === id ? { ...c, name, updatedAt: Date.now() } : c
          ),
        }));
      },

      setActiveCollection: (id: string | null) => {
        set({ activeCollectionId: id });
      },

      setSelectedRequestId: (id: string | null) => {
        set({ selectedRequestId: id });
      },

      addRequest: (collectionId: string, parentId: string | null, request: Partial<RequestItem>) => {
        const newRequest: RequestItem = {
          id: generateId(),
          name: request.name || '新请求',
          type: 'request',
          method: request.method || 'GET',
          url: request.url || '',
          params: request.params || [],
          headers: request.headers || [],
          body: request.body || { type: 'none' },
          assertions: request.assertions || [],
          parentId,
        };

        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            if (!parentId) {
              return { ...c, items: [...c.items, newRequest], updatedAt: Date.now() };
            }
            const addToFolder = (items: CollectionItem[]): CollectionItem[] => {
              return items.map((item) => {
                if (item.id === parentId && item.type === 'folder') {
                  return { ...item, children: [...item.children, newRequest], expanded: true };
                }
                if (item.type === 'folder') {
                  return { ...item, children: addToFolder(item.children) };
                }
                return item;
              });
            };
            return { ...c, items: addToFolder(c.items), updatedAt: Date.now() };
          }),
        }));

        return newRequest.id;
      },

      updateRequest: (collectionId: string, requestId: string, updates: Partial<RequestItem>) => {
        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            return {
              ...c,
              items: updateItemInTree(c.items, requestId, updates),
              updatedAt: Date.now(),
            };
          }),
        }));
      },

      deleteRequest: (collectionId: string, requestId: string) => {
        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            return { ...c, items: removeItemById(c.items, requestId), updatedAt: Date.now() };
          }),
          selectedRequestId: state.selectedRequestId === requestId ? null : state.selectedRequestId,
        }));
      },

      getRequestById: (requestId: string, collectionId?: string): (RequestItem & { collectionId: string }) | null => {
        const { collections } = get();
        const collectionsToSearch = collectionId
          ? collections.filter((c) => c.id === collectionId)
          : collections;

        for (const collection of collectionsToSearch) {
          const item = findItemById(collection.items, requestId);
          if (item?.type === 'request') {
            return { ...item, collectionId: collection.id };
          }
        }
        return null;
      },

      addFolder: (collectionId: string, parentId: string | null, name: string) => {
        const newFolder: FolderItem = {
          id: generateId(),
          name,
          type: 'folder',
          children: [],
          parentId,
          expanded: true,
        };

        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            if (!parentId) {
              return { ...c, items: [...c.items, newFolder], updatedAt: Date.now() };
            }
            const addToFolder = (items: CollectionItem[]): CollectionItem[] => {
              return items.map((item) => {
                if (item.id === parentId && item.type === 'folder') {
                  return { ...item, children: [...item.children, newFolder] };
                }
                if (item.type === 'folder') {
                  return { ...item, children: addToFolder(item.children) };
                }
                return item;
              });
            };
            return { ...c, items: addToFolder(c.items), updatedAt: Date.now() };
          }),
        }));
      },

      toggleFolder: (collectionId: string, folderId: string) => {
        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            const toggle = (items: CollectionItem[]): CollectionItem[] => {
              return items.map((item) => {
                if (item.id === folderId && item.type === 'folder') {
                  return { ...item, expanded: !item.expanded };
                }
                if (item.type === 'folder') {
                  return { ...item, children: toggle(item.children) };
                }
                return item;
              });
            };
            return { ...c, items: toggle(c.items) };
          }),
        }));
      },

      renameItem: (collectionId: string, itemId: string, name: string) => {
        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            return {
              ...c,
              items: updateItemInTree(c.items, itemId, { name } as Partial<CollectionItem>),
              updatedAt: Date.now(),
            };
          }),
        }));
      },

      deleteItem: (collectionId: string, itemId: string) => {
        set((state) => ({
          collections: state.collections.map((c) => {
            if (c.id !== collectionId) return c;
            return { ...c, items: removeItemById(c.items, itemId), updatedAt: Date.now() };
          }),
          selectedRequestId: state.selectedRequestId === itemId ? null : state.selectedRequestId,
        }));
      },

      setContextMenu: (menu) => set({ contextMenu: menu }),

      exportCollection: async (id: string) => {
        const collection = get().collections.find((c) => c.id === id);
        if (!collection) return;

        const exportData = JSON.stringify(collection, null, 2);
        const filePath = await window.electronAPI.showSaveDialog({
          title: '导出集合',
          defaultPath: `${collection.name}.json`,
          filters: [{ name: 'JSON 文件', extensions: ['json'] }],
        });

        if (filePath) {
          await window.electronAPI.writeFile(filePath, exportData);
        }
      },

      importCollection: async () => {
        const filePath = await window.electronAPI.showOpenDialog({
          title: '导入集合',
          filters: [{ name: 'JSON 文件', extensions: ['json'] }],
          properties: ['openFile'],
        });

        if (filePath) {
          const content = await window.electronAPI.readFile(filePath);
          try {
            const collection = JSON.parse(content) as Collection;
            collection.id = generateId();
            collection.createdAt = Date.now();
            collection.updatedAt = Date.now();
            set((state) => ({
              collections: [...state.collections, collection],
            }));
          } catch (e) {
            console.error('导入集合失败:', e);
          }
        }
      },

      loadFromStore: (collectionsData: Collection[]) => {
        set({ collections: collectionsData });
      },

      closeContextMenu: () => {
        set({ contextMenu: null });
      },

      getCollectionById: (id: string) => {
        return get().collections.find((c) => c.id === id) || null;
      },

      getFolderById: (folderId: string) => {
        const { collections } = get();
        for (const collection of collections) {
          const findFolder = (items: CollectionItem[]): FolderItem | null => {
            for (const item of items) {
              if (item.id === folderId && item.type === 'folder') {
                return item;
              }
              if (item.type === 'folder') {
                const found = findFolder(item.children);
                if (found) return found;
              }
            }
            return null;
          };
          const folder = findFolder(collection.items);
          if (folder) {
            return { ...folder, collectionId: collection.id };
          }
        }
        return null;
      },
    }),
    {
      name: 'apidebug-collections',
      partialize: (state) => ({ collections: state.collections }),
    }
  )
);

useCollectionStore.subscribe(
  (state) => {
    try {
      window.electronAPI.storeSet('collections', state.collections);
    } catch (e) {
      console.error('Failed to sync collections:', e);
    }
  }
);
