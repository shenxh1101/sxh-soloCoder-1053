import { useState } from 'react';
import { Plus, FolderPlus, Download, Upload, ChevronLeft, ChevronRight, Search, FolderKanban } from 'lucide-react';
import { useCollectionStore } from '../../store/collection';
import { CollectionTree } from './CollectionTree';
import { ContextMenu } from '../common/ContextMenu';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';

export function Sidebar() {
  const {
    collections,
    activeCollectionId,
    setActiveCollection,
    setContextMenu,
    contextMenu,
    createCollection,
    addFolder,
    exportCollection,
    importCollection,
    addRequest,
    renameCollection,
    deleteCollection,
  } = useCollectionStore();

  const [collapsed, setCollapsed] = useState(false);
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const handleCreateCollection = () => {
    if (newCollectionName.trim()) {
      createCollection(newCollectionName.trim());
      setNewCollectionName('');
      setShowNewCollection(false);
    }
  };

  const handleContextMenu = (e: React.MouseEvent, itemId: string, itemType: 'collection' | 'folder' | 'request') => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, itemId, itemType });
  };

  const getContextMenuItems = () => {
    if (!contextMenu) return [];
    const { itemId, itemType } = contextMenu;

    if (itemType === 'collection') {
      return [
        {
          label: '新建请求',
          icon: <Plus size={14} />,
          onClick: () => {
            const requestId = addRequest(itemId, null, { name: '新请求', method: 'GET' });
            setActiveCollection(itemId);
            useCollectionStore.getState().setSelectedRequestId(requestId);
          },
        },
        {
          label: '新建文件夹',
          icon: <FolderPlus size={14} />,
          onClick: () => addFolder(itemId, null, '新文件夹'),
        },
        { label: '重命名', icon: null, onClick: () => renameCollection(itemId, prompt('输入新名称') || '未命名') },
        { divider: true, label: '', onClick: () => {} },
        {
          label: '导出',
          icon: <Download size={14} />,
          onClick: () => exportCollection(itemId),
        },
        {
          label: '导入',
          icon: <Upload size={14} />,
          onClick: () => importCollection(),
        },
        { divider: true, label: '', onClick: () => {} },
        {
          label: '删除',
          icon: null,
          danger: true,
          onClick: () => {
            if (confirm('确定要删除此集合吗？')) {
              deleteCollection(itemId);
            }
          },
        },
      ];
    }

    return [];
  };

  if (collapsed) {
    return (
      <div className="h-full w-[60px] bg-[var(--bg-secondary)] border-r border-[var(--border-color)] flex flex-col items-center py-3 gap-2">
        <div className="w-10 h-10 rounded-lg bg-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
          <FolderKanban size={20} />
        </div>
        <Button
          variant="ghost"
          size="icon"
          icon={<Plus size={18} />}
          onClick={() => setShowNewCollection(true)}
          className="mt-2"
        />
        {collections.slice(0, 5).map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCollection(c.id === activeCollectionId ? null : c.id)}
            className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
              activeCollectionId === c.id
                ? 'bg-[var(--accent)] text-[var(--bg-primary)]'
                : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
            title={c.name}
          >
            {c.name.charAt(0).toUpperCase()}
          </button>
        ))}
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="icon"
          icon={<ChevronRight size={18} />}
          onClick={() => setCollapsed(false)}
        />
      </div>
    );
  }

  return (
    <div className="h-full w-[280px] bg-[var(--bg-secondary)] border-r border-[var(--border-color)] flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <FolderKanban size={16} className="text-[var(--accent)]" />
          集合
        </h2>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            icon={<Plus size={16} />}
            onClick={() => setShowNewCollection(true)}
            title="新建集合"
          />
          <Button
            variant="ghost"
            size="icon"
            icon={<Download size={16} />}
            onClick={() => importCollection()}
            title="导入集合"
          />
          <Button
            variant="ghost"
            size="icon"
            icon={<ChevronLeft size={16} />}
            onClick={() => setCollapsed(true)}
            title="收起侧边栏"
          />
        </div>
      </div>

      <div className="px-3 py-2 border-b border-[var(--border-color)]">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索集合..."
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-[var(--bg-tertiary)] border border-transparent rounded text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-active)] transition-colors"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {collections.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)] text-sm gap-3">
            <FolderKanban size={40} className="opacity-50" />
            <p>暂无集合</p>
            <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => setShowNewCollection(true)}>
              创建集合
            </Button>
          </div>
        ) : (
          collections.map((collection) => (
            <div
              key={collection.id}
              className={`mb-1 rounded transition-all ${
                activeCollectionId === collection.id ? 'bg-[var(--bg-hover)]/50' : ''
              }`}
            >
              <div
                className={`flex items-center justify-between px-2 py-1.5 rounded cursor-pointer hover:bg-[var(--bg-hover)] transition-colors ${
                  activeCollectionId === collection.id ? 'bg-[var(--bg-hover)]' : ''
                }`}
                onClick={() => setActiveCollection(collection.id === activeCollectionId ? null : collection.id)}
                onContextMenu={(e) => handleContextMenu(e, collection.id, 'collection')}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      activeCollectionId === collection.id ? 'bg-[var(--accent)] animate-pulse' : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {collection.name}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    ({collection.items.length})
                  </span>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon"
                    icon={<Plus size={14} />}
                    className="w-6 h-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      const requestId = addRequest(collection.id, null, { name: '新请求', method: 'GET' });
                      setActiveCollection(collection.id);
                      useCollectionStore.getState().setSelectedRequestId(requestId);
                    }}
                  />
                </div>
              </div>

              {activeCollectionId === collection.id && (
                <div className="ml-3 border-l border-[var(--border-color)] pl-2 mt-0.5">
                  <CollectionTree
                    collectionId={collection.id}
                    items={collection.items}
                    onContextMenu={handleContextMenu}
                    searchQuery={searchQuery}
                  />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems()}
          onClose={() => setContextMenu(null)}
        />
      )}

      <Modal
        open={showNewCollection}
        onClose={() => setShowNewCollection(false)}
        title="新建集合"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowNewCollection(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={handleCreateCollection}>
              创建
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              集合名称
            </label>
            <Input
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="例如：用户服务 API"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateCollection();
              }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
