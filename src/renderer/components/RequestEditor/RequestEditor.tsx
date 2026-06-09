import { useState, useEffect } from 'react';
import { X, Play, Save, Copy, MoreHorizontal, CheckCircle2, AlertCircle } from 'lucide-react';
import { useRequestStore } from '../../store/request';
import { useCollectionStore } from '../../store/collection';
import { sendRequest, copyRequestAsCurl } from '../../services/requestService';
import { getMethodColor, getMethodBgColor } from '../../utils/format';
import { ParamsEditor } from './ParamsEditor';
import { HeadersEditor } from './HeadersEditor';
import { BodyEditor } from './BodyEditor';
import { AssertionsEditor } from './AssertionsEditor';
import { Button } from '../common/Button';
import { Select } from '../common/Select';
import { Input } from '../common/Input';
import type { HttpMethod, RequestItem } from '../../../types';

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

interface RequestEditorProps {
  onSave?: () => void;
}

type EditorTab = 'params' | 'headers' | 'body' | 'assertions';

export function RequestEditor({ onSave }: RequestEditorProps) {
  const { tabs, activeTabId, activateTab, closeTab, closeOtherTabs, closeAllTabs, setTabDirty } =
    useRequestStore();
  const { getRequestById, updateRequest, collections } = useCollectionStore();

  const [editorTab, setEditorTab] = useState<EditorTab>('params');
  const [copied, setCopied] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const request = activeTab
    ? getRequestById(activeTab.requestId, activeTab.collectionId)
    : null;

  useEffect(() => {
    if (request) {
      setEditorTab('params');
    }
  }, [activeTabId]);

  if (!activeTab || !request) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center">
            <Play size={32} className="text-[var(--accent)]" />
          </div>
          <p className="text-lg font-medium text-[var(--text-secondary)]">选择一个请求开始调试</p>
          <p className="text-sm mt-1">从左侧集合中选择或创建新的请求</p>
        </div>
      </div>
    );
  }

  const collection = collections.find((c) => c.id === activeTab.collectionId);

  const handleMethodChange = (method: HttpMethod) => {
    updateRequest(activeTab.collectionId, activeTab.requestId, { method });
    setTabDirty(activeTab.id, true);
  };

  const handleUrlChange = (url: string) => {
    updateRequest(activeTab.collectionId, activeTab.requestId, { url });
    setTabDirty(activeTab.id, true);
  };

  const handleNameChange = (name: string) => {
    updateRequest(activeTab.collectionId, activeTab.requestId, { name });
    setTabDirty(activeTab.id, true);
  };

  const handleSend = () => {
    sendRequest(activeTab.id);
  };

  const handleSave = () => {
    setTabDirty(activeTab.id, false);
    onSave?.();
  };

  const handleCopyCurl = async () => {
    const curl = copyRequestAsCurl(request);
    await navigator.clipboard.writeText(curl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleSend();
    }
    if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div
      className="flex-1 flex flex-col bg-[var(--bg-primary)] min-w-0"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <div className="flex items-center gap-1 px-2 py-1 bg-[var(--bg-secondary)] border-b border-[var(--border-color)] overflow-x-auto">
        {tabs.map((tab) => {
          const req = getRequestById(tab.requestId, tab.collectionId);
          if (!req) return null;

          return (
            <div
              key={tab.id}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-t cursor-pointer transition-all min-w-[120px] max-w-[200px] ${
                tab.id === activeTabId
                  ? 'bg-[var(--bg-primary)] border border-[var(--border-color)] border-b-[var(--bg-primary)] -mb-px'
                  : 'bg-[var(--bg-tertiary)] border border-transparent hover:bg-[var(--bg-hover)]'
              }`}
              onClick={() => activateTab(tab.id)}
            >
              <span className={`text-xs font-bold ${getMethodColor(req.method)}`}>
                {req.method}
              </span>
              <span className="flex-1 truncate text-sm text-[var(--text-primary)]">
                {req.name}
              </span>
              {tab.isDirty && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              )}
              {tab.response && (
                <span
                  className={`w-2 h-2 rounded-full ${
                    tab.response.status >= 200 && tab.response.status < 300
                      ? 'bg-[var(--success)]'
                      : tab.response.status >= 400
                      ? 'bg-[var(--error)]'
                      : 'bg-[var(--warning)]'
                  }`}
                />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="w-5 h-5 flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <X size={12} />
              </button>
            </div>
          );
        })}

        {tabs.length > 0 && (
          <div className="relative ml-2">
            <Button variant="ghost" size="icon" icon={<MoreHorizontal size={16} />} />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Input
            value={request.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="请求名称"
            className="max-w-[200px] bg-transparent border-none focus:shadow-none p-0 text-base font-medium"
          />
          {collection && (
            <span className="text-xs text-[var(--text-muted)]">in {collection.name}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={copied ? <CheckCircle2 size={14} className="text-[var(--success)]" /> : <Copy size={14} />}
            onClick={handleCopyCurl}
          >
            {copied ? '已复制' : '复制 cURL'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Save size={14} />}
            onClick={handleSave}
            disabled={!activeTab.isDirty}
          >
            保存
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border-color)]">
        <div className="relative">
          <Select
            value={request.method}
            onChange={(e) => handleMethodChange(e.target.value as HttpMethod)}
            className={`w-[110px] font-bold text-sm ${getMethodColor(request.method)} ${getMethodBgColor(request.method)} border-[var(--border-color)]`}
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m} className="bg-[var(--bg-secondary)]">
                {m}
              </option>
            ))}
          </Select>
        </div>

        <Input
          value={request.url}
          onChange={(e) => handleUrlChange(e.target.value)}
          placeholder="输入请求 URL，例如 https://api.example.com/users"
          className="flex-1 font-mono text-sm"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleSend();
            }
          }}
        />

        <Button
          variant="primary"
          size="md"
          icon={<Play size={16} />}
          onClick={handleSend}
          loading={activeTab.loading}
          className="min-w-[100px]"
        >
          发送
        </Button>
      </div>

      <div className="flex items-center gap-1 px-4 border-b border-[var(--border-color)]">
        {(['params', 'headers', 'body', 'assertions'] as EditorTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setEditorTab(tab)}
            className={`tab ${editorTab === tab ? 'tab-active' : ''}`}
          >
            {tab === 'params' && 'Params'}
            {tab === 'headers' && 'Headers'}
            {tab === 'body' && 'Body'}
            {tab === 'assertions' && (
              <span className="flex items-center gap-1.5">
                Assertions
                {request.assertions.length > 0 && (
                  <span className="px-1.5 py-0.5 text-xs rounded bg-[var(--bg-tertiary)] text-[var(--text-muted)]">
                    {request.assertions.length}
                  </span>
                )}
              </span>
            )}
          </button>
        ))}

        <div className="flex-1" />

        {request.assertions.length > 0 && activeTab.assertions && (
          <div className="flex items-center gap-1 text-xs">
            {activeTab.assertions.every((a) => a.passed) ? (
              <CheckCircle2 size={14} className="text-[var(--success)]" />
            ) : (
              <AlertCircle size={14} className="text-[var(--error)]" />
            )}
            <span
              className={
                activeTab.assertions.every((a) => a.passed)
                  ? 'text-[var(--success)]'
                  : 'text-[var(--error)]'
              }
            >
              {activeTab.assertions.filter((a) => a.passed).length}/{activeTab.assertions.length} 通过
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {editorTab === 'params' && (
          <ParamsEditor
            params={request.params}
            onChange={(params) => {
              updateRequest(activeTab.collectionId, activeTab.requestId, { params });
              setTabDirty(activeTab.id, true);
            }}
          />
        )}
        {editorTab === 'headers' && (
          <HeadersEditor
            headers={request.headers}
            onChange={(headers) => {
              updateRequest(activeTab.collectionId, activeTab.requestId, { headers });
              setTabDirty(activeTab.id, true);
            }}
          />
        )}
        {editorTab === 'body' && (
          <BodyEditor
            body={request.body}
            onChange={(body) => {
              updateRequest(activeTab.collectionId, activeTab.requestId, { body });
              setTabDirty(activeTab.id, true);
            }}
          />
        )}
        {editorTab === 'assertions' && (
          <AssertionsEditor
            assertions={request.assertions}
            onChange={(assertions) => {
              updateRequest(activeTab.collectionId, activeTab.requestId, { assertions });
              setTabDirty(activeTab.id, true);
            }}
          />
        )}
      </div>
    </div>
  );
}
