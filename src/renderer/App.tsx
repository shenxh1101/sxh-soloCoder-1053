import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar/Sidebar';
import { TopBar } from './components/TopBar/TopBar';
import { RequestEditor } from './components/RequestEditor/RequestEditor';
import { ResponsePanel } from './components/ResponsePanel/ResponsePanel';
import { HistoryPanel } from './components/History/HistoryPanel';
import { EnvironmentManager } from './components/Environment/EnvironmentManager';
import { useEnvironmentStore } from './store/environment';
import { useCollectionStore } from './store/collection';
import { useHistoryStore } from './store/history';
import { ContextMenu } from './components/common/ContextMenu';
import type { ContextMenuItem } from './components/common/ContextMenu';

export default function App() {
  const { showManager, setShowManager, loadFromStore } = useEnvironmentStore();
  const { loadFromStore: loadCollectionsFromStore, contextMenu, closeContextMenu, getCollectionById, getRequestById, getFolderById } =
    useCollectionStore();
  const { loadFromStore: loadHistoryFromStore } = useHistoryStore();

  const [contextMenuItems, setContextMenuItems] = useState<ContextMenuItem[]>([]);

  useEffect(() => {
    if (contextMenu) {
      const items: ContextMenuItem[] = [];
      const { itemId, itemType } = contextMenu;

      if (itemType === 'collection') {
        items.push(
          { label: '新建请求', icon: 'plus', action: () => {
            const collection = getCollectionById(itemId);
            if (collection) {
              const newId = useCollectionStore.getState().addRequest(itemId, null, { name: '新请求' });
              useCollectionStore.getState().setSelectedRequestId(newId);
            }
            closeContextMenu();
          }},
          { label: '新建文件夹', icon: 'folder-plus', action: () => {
            useCollectionStore.getState().addFolder(itemId, null, '新文件夹');
            closeContextMenu();
          }},
          { label: '重命名', icon: 'edit', action: () => {
            const name = prompt('输入新名称:');
            if (name) {
              useCollectionStore.getState().renameCollection(itemId, name);
            }
            closeContextMenu();
          }},
          { label: '导出', icon: 'download', action: () => {
            useCollectionStore.getState().exportCollection(itemId);
            closeContextMenu();
          }},
          { type: 'divider' },
          { label: '删除', icon: 'trash', danger: true, action: () => {
            if (confirm('确定要删除此集合吗？')) {
              useCollectionStore.getState().deleteCollection(itemId);
            }
            closeContextMenu();
          }},
        );
      } else if (itemType === 'folder') {
        const folder = getFolderById(contextMenu.itemId);
        const collectionId = folder?.collectionId || '';
        items.push(
          { label: '新建请求', icon: 'plus', action: () => {
            const newId = useCollectionStore.getState().addRequest(collectionId, itemId, { name: '新请求' });
            useCollectionStore.getState().setSelectedRequestId(newId);
            closeContextMenu();
          }},
          { label: '新建子文件夹', icon: 'folder-plus', action: () => {
            useCollectionStore.getState().addFolder(collectionId, itemId, '新文件夹');
            closeContextMenu();
          }},
          { label: '重命名', icon: 'edit', action: () => {
            const name = prompt('输入新名称:');
            if (name) {
              useCollectionStore.getState().renameItem(collectionId, itemId, name);
            }
            closeContextMenu();
          }},
          { type: 'divider' },
          { label: '删除', icon: 'trash', danger: true, action: () => {
            if (confirm('确定要删除此文件夹吗？')) {
              useCollectionStore.getState().deleteItem(collectionId, itemId);
            }
            closeContextMenu();
          }},
        );
      } else if (itemType === 'request') {
        const request = getRequestById(contextMenu.itemId);
        const collectionId = request?.collectionId || '';
        items.push(
          { label: '重命名', icon: 'edit', action: () => {
            const name = prompt('输入新名称:');
            if (name) {
              useCollectionStore.getState().renameItem(collectionId, itemId, name);
            }
            closeContextMenu();
          }},
          { label: '复制', icon: 'copy', action: () => {
            if (request) {
              useCollectionStore.getState().addRequest(collectionId, request.parentId, {
                ...request,
                name: request.name + ' (副本)',
              });
            }
            closeContextMenu();
          }},
          { type: 'divider' },
          { label: '删除', icon: 'trash', danger: true, action: () => {
            if (confirm('确定要删除此请求吗？')) {
              useCollectionStore.getState().deleteItem(collectionId, itemId);
            }
            closeContextMenu();
          }},
        );
      }

      setContextMenuItems(items);
    }
  }, [contextMenu, closeContextMenu, getCollectionById, getFolderById, getRequestById]);

  useEffect(() => {
    const init = async () => {
      if (!window.electronAPI?.storeGet) {
        return;
      }

      try {
        const collections = await window.electronAPI.storeGet('collections');
        const environments = await window.electronAPI.storeGet('environments');
        const activeEnvironmentId = await window.electronAPI.storeGet('activeEnvironmentId');
        const history = await window.electronAPI.storeGet('history');

        if (collections && Array.isArray(collections) && collections.length > 0) {
          loadCollectionsFromStore(collections);
        }
        if (environments && Array.isArray(environments) && environments.length > 0) {
          loadFromStore(environments, activeEnvironmentId);
        }
        if (history && Array.isArray(history) && history.length > 0) {
          loadHistoryFromStore(history);
        }
      } catch (error) {
        console.error('Failed to load data from store:', error);
      }
    };

    init();
  }, [loadCollectionsFromStore, loadFromStore, loadHistoryFromStore]);

  return (
    <div className="h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden">
      <TopBar />

      <div className="flex-1 flex overflow-hidden relative">
        <Sidebar />

        <div className="flex-1 flex min-w-0">
          <RequestEditor />
          <ResponsePanel />
        </div>

        <HistoryPanel />
      </div>

      {showManager && <EnvironmentManager open={showManager} onClose={() => setShowManager(false)} />}

      {contextMenu && contextMenuItems.length > 0 && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenuItems}
          onClose={closeContextMenu}
        />
      )}
    </div>
  );
}
