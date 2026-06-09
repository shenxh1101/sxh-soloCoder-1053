import { ChevronRight, ChevronDown, FileText, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { useCollectionStore } from '../../store/collection';
import { useRequestStore } from '../../store/request';
import { getMethodColor } from '../../utils/format';
import type { CollectionItem } from '../../../types';
import { ContextMenu } from '../common/ContextMenu';

interface CollectionTreeProps {
  collectionId: string;
  items: CollectionItem[];
  level?: number;
  onContextMenu: (e: React.MouseEvent, itemId: string, itemType: 'collection' | 'folder' | 'request') => void;
  searchQuery?: string;
}

export function CollectionTree({
  collectionId,
  items,
  level = 0,
  onContextMenu,
  searchQuery = '',
}: CollectionTreeProps) {
  const {
    selectedRequestId,
    setSelectedRequestId,
    toggleFolder,
    addRequest,
    addFolder,
    renameItem,
    deleteItem,
    contextMenu,
    setContextMenu,
    getRequestById,
  } = useCollectionStore();

  const { openTab } = useRequestStore();

  const handleItemClick = (item: CollectionItem) => {
    if (item.type === 'folder') {
      toggleFolder(collectionId, item.id);
    } else {
      setSelectedRequestId(item.id);
      openTab(collectionId, item.id);
    }
  };

  const handleContextMenu = (e: React.MouseEvent, item: CollectionItem) => {
    e.preventDefault();
    e.stopPropagation();
    onContextMenu(e, item.id, item.type);
  };

  const getContextMenuItems = (item: CollectionItem) => {
    if (!contextMenu) return [];

    if (item.type === 'folder') {
      return [
        {
          label: '新建请求',
          icon: <Plus size={14} />,
          onClick: () => {
            const requestId = addRequest(collectionId, item.id, { name: '新请求', method: 'GET' });
            setSelectedRequestId(requestId);
            openTab(collectionId, requestId);
          },
        },
        {
          label: '新建文件夹',
          icon: <FolderPlus size={14} />,
          onClick: () => addFolder(collectionId, item.id, '新文件夹'),
        },
        { divider: true, label: '', onClick: () => {} },
        { label: '重命名', icon: null, onClick: () => renameItem(collectionId, item.id, prompt('输入新名称') || '未命名') },
        {
          label: '删除',
          icon: <Trash2 size={14} />,
          danger: true,
          onClick: () => {
            if (confirm('确定要删除此文件夹吗？')) {
              deleteItem(collectionId, item.id);
            }
          },
        },
      ];
    }

    if (item.type === 'request') {
      const request = getRequestById(item.id, collectionId);
      return [
        {
          label: '重命名',
          icon: null,
          onClick: () => renameItem(collectionId, item.id, prompt('输入新名称') || item.name),
        },
        {
          label: '复制请求',
          icon: null,
          onClick: () => {
            if (request) {
              const newId = addRequest(collectionId, request.parentId, {
                ...request,
                name: request.name + ' (副本)',
              });
              setSelectedRequestId(newId);
              openTab(collectionId, newId);
            }
          },
        },
        {
          label: '删除',
          icon: <Trash2 size={14} />,
          danger: true,
          onClick: () => {
            if (confirm('确定要删除此请求吗？')) {
              deleteItem(collectionId, item.id);
            }
          },
        },
      ];
    }

    return [];
  };

  const filterItems = (items: CollectionItem[]): CollectionItem[] => {
    if (!searchQuery.trim()) return items;

    const query = searchQuery.toLowerCase();
    return items.filter((item) => {
      if (item.name.toLowerCase().includes(query)) return true;
      if (item.type === 'request') {
        return item.url.toLowerCase().includes(query);
      }
      if (item.type === 'folder') {
        return filterItems(item.children).length > 0;
      }
      return false;
    }).map((item) => {
      if (item.type === 'folder') {
        return { ...item, children: filterItems(item.children), expanded: true };
      }
      return item;
    });
  };

  const filteredItems = filterItems(items);

  if (filteredItems.length === 0 && searchQuery.trim()) {
    return <div className="text-xs text-[var(--text-muted)] py-2">无匹配结果</div>;
  }

  return (
    <>
      {filteredItems.map((item) => (
        <div key={item.id}>
          <div
            className={`flex items-center gap-1.5 px-2 py-1 rounded cursor-pointer transition-all group ${
              selectedRequestId === item.id && item.type === 'request'
                ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                : 'hover:bg-[var(--bg-hover)] text-[var(--text-primary)]'
            }`}
            style={{ paddingLeft: `${level * 12 + 8}px` }}
            onClick={() => handleItemClick(item)}
            onContextMenu={(e) => handleContextMenu(e, item)}
            onDoubleClick={() => {
              if (item.type === 'request') {
                const newName = prompt('重命名', item.name);
                if (newName) renameItem(collectionId, item.id, newName);
              }
            }}
          >
            {item.type === 'folder' ? (
              <>
                {item.expanded ? (
                  <ChevronDown size={14} className="text-[var(--text-muted)] flex-shrink-0" />
                ) : (
                  <ChevronRight size={14} className="text-[var(--text-muted)] flex-shrink-0" />
                )}
                <FolderPlus size={14} className="text-[var(--info)] flex-shrink-0" />
              </>
            ) : (
              <>
                <span className="w-3.5" />
                <FileText size={14} className={`flex-shrink-0 ${getMethodColor(item.method)}`} />
              </>
            )}

            <span className="flex-1 truncate text-sm">{item.name}</span>

            {item.type === 'request' && (
              <span className={`text-xs font-mono font-medium ${getMethodColor(item.method)}`}>
                {item.method}
              </span>
            )}

            {item.type === 'folder' && (
              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const requestId = addRequest(collectionId, item.id, { name: '新请求', method: 'GET' });
                    setSelectedRequestId(requestId);
                    openTab(collectionId, requestId);
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-hover)]"
                >
                  <Plus size={12} />
                </button>
              </div>
            )}
          </div>

          {item.type === 'folder' && item.expanded && (
            <div className="ml-2 border-l border-[var(--border-color)]/50 pl-2">
              <CollectionTree
                collectionId={collectionId}
                items={item.children}
                level={level + 1}
                onContextMenu={onContextMenu}
                searchQuery={searchQuery}
              />
            </div>
          )}

          {contextMenu?.itemId === item.id && (
            <ContextMenu
              x={contextMenu.x}
              y={contextMenu.y}
              items={getContextMenuItems(item)}
              onClose={() => setContextMenu(null)}
            />
          )}
        </div>
      ))}
    </>
  );
}
