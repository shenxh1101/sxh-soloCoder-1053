import { useState, useMemo } from 'react';
import {
  Clock,
  Search,
  X,
  ChevronRight,
  Play,
  Trash2,
  CheckSquare,
  Square,
  Filter,
} from 'lucide-react';
import { useHistoryStore } from '../../store/history';
import { useRequestStore } from '../../store/request';
import { useCollectionStore } from '../../store/collection';
import { formatDate, formatTime, getMethodColor, getStatusColor } from '../../utils/format';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import type { HistoryItem } from '../../../types';

export function HistoryPanel() {
  const { showPanel, togglePanel, history, clearHistory, toggleCompareItem, compareItems } =
    useHistoryStore();
  const { openTab } = useRequestStore();
  const { getRequestById } = useCollectionStore();

  const [search, setSearch] = useState('');
  const [filterMethod, setFilterMethod] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      if (search) {
        const searchLower = search.toLowerCase();
        if (
          !item.url.toLowerCase().includes(searchLower) &&
          !item.method.toLowerCase().includes(searchLower) &&
          item.name?.toLowerCase().includes(searchLower) === false
        ) {
          return false;
        }
      }

      if (filterMethod !== 'all' && item.method !== filterMethod) {
        return false;
      }

      if (filterStatus !== 'all') {
        if (!item.response) return false;
        const status = item.response.status;
        if (filterStatus === '2xx' && (status < 200 || status >= 300)) return false;
        if (filterStatus === '4xx' && (status < 400 || status >= 500)) return false;
        if (filterStatus === '5xx' && status < 500) return false;
      }

      return true;
    });
  }, [history, search, filterMethod, filterStatus]);

  const handleReplay = (item: HistoryItem) => {
    const request = getRequestById(item.requestId, item.collectionId);
    if (request) {
      openTab(item.collectionId, item.requestId);
    }
  };

  const handleClearHistory = () => {
    if (confirm('确定要清空所有历史记录吗？')) {
      clearHistory();
    }
  };

  if (!showPanel) {
    return null;
  }

  const methods = ['all', 'GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
  const statuses = ['all', '2xx', '4xx', '5xx'];

  return (
    <div className="absolute inset-0 bg-[var(--bg-primary)] z-20 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-2">
          <Clock size={18} className="text-[var(--accent)]" />
          <span className="font-medium text-[var(--text-primary)]">历史记录</span>
          <span className="text-xs text-[var(--text-muted)]">({filteredHistory.length})</span>
        </div>
        <Button variant="ghost" size="icon" icon={<X size={16} />} onClick={togglePanel} />
      </div>

      <div className="p-3 border-b border-[var(--border-color)] space-y-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索 URL 或方法..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={14} className="text-[var(--text-muted)]" />
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            className="flex-1 h-8 px-2 text-xs rounded-md bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
          >
            {methods.map((m) => (
              <option key={m} value={m}>
                {m === 'all' ? '所有方法' : m}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex-1 h-8 px-2 text-xs rounded-md bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? '所有状态' : s}
              </option>
            ))}
          </select>
        </div>

        {compareItems.length > 0 && (
          <div className="flex items-center justify-between px-3 py-2 rounded-md bg-[var(--accent)]/10 border border-[var(--accent)]/30">
            <span className="text-xs text-[var(--accent)]">
              已选择 {compareItems.length} 条记录进行对比
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const historyStore = useHistoryStore.getState();
                historyStore.clearCompareItems();
              }}
            >
              清除
            </Button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
        <span className="text-xs text-[var(--text-muted)]">
          {compareItems.length > 0 ? '勾选两条记录进行对比' : '点击重放请求，勾选进行对比'}
        </span>
        <Button variant="ghost" size="sm" icon={<Trash2 size={14} />} onClick={handleClearHistory}>
          清空
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)]">
            <Clock size={32} className="mb-2 opacity-50" />
            <p className="text-sm">暂无历史记录</p>
            <p className="text-xs mt-1">发送请求后将自动保存到这里</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {filteredHistory.map((item) => (
              <HistoryItemRow
                key={item.id}
                item={item}
                onReplay={handleReplay}
                onToggleCompare={toggleCompareItem}
                isSelected={compareItems.includes(item.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface HistoryItemRowProps {
  item: HistoryItem;
  onReplay: (item: HistoryItem) => void;
  onToggleCompare: (id: string) => void;
  isSelected: boolean;
}

function HistoryItemRow({ item, onReplay, onToggleCompare, isSelected }: HistoryItemRowProps) {
  return (
    <div
      className={`group px-4 py-3 hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer ${
        isSelected ? 'bg-[var(--accent)]/10' : ''
      }`}
    >
      <div className="flex items-center gap-2 mb-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleCompare(item.id);
          }}
          className="text-[var(--text-muted)] hover:text-[var(--accent)]"
        >
          {isSelected ? (
            <CheckSquare size={14} className="text-[var(--accent)]" />
          ) : (
            <Square size={14} className="opacity-0 group-hover:opacity-100" />
          )}
        </button>

        <span className={`text-xs font-bold ${getMethodColor(item.method)} min-w-[50px]`}>
          {item.method}
        </span>

        {item.response && (
          <span className={`text-xs font-mono ${getStatusColor(item.response.status)} min-w-[40px]`}>
            {item.response.status}
          </span>
        )}

        <span className="flex-1 text-sm text-[var(--text-primary)] truncate font-mono">
          {item.name || item.url}
        </span>

        {item.response && (
          <span className="text-xs text-[var(--text-muted)]">
            {formatTime(item.response.time)}
          </span>
        )}

        <Button
          variant="ghost"
          size="icon"
          icon={<Play size={14} />}
          onClick={(e) => {
            e.stopPropagation();
            onReplay(item);
          }}
          className="opacity-0 group-hover:opacity-100"
          title="重放请求"
        />
      </div>

      <div className="flex items-center gap-3 ml-6 text-xs">
        <span className="text-[var(--text-muted)] truncate font-mono">{item.url}</span>
        <span className="text-[var(--text-muted)] shrink-0">{formatDate(item.createdAt)}</span>
      </div>
    </div>
  );
}
