import { useState, useMemo } from 'react';
import {
  FileText,
  Table,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ChevronDown,
  Copy,
  Download,
  RefreshCw,
  ArrowLeftRight,
} from 'lucide-react';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { html } from '@codemirror/lang-html';
import { xml } from '@codemirror/lang-xml';
import { useRequestStore } from '../../store/request';
import { useHistoryStore } from '../../store/history';
import { formatTime, formatBytes, getStatusColor, detectContentType } from '../../utils/format';
import { diffJson, diffLines, renderDiffToHtml, getDiffStats } from '../../utils/diff';
import { Button } from '../common/Button';
import type { ResponseData, Assertion } from '../../../types';

type ResponseTab = 'body' | 'headers' | 'cookies' | 'assertions';
type ViewMode = 'pretty' | 'raw' | 'compare';

export function ResponsePanel() {
  const { tabs, activeTabId } = useRequestStore();
  const { compareItems, getCompareItems, clearCompareItems } = useHistoryStore();
  const [tab, setTab] = useState<ResponseTab>('body');
  const [viewMode, setViewMode] = useState<ViewMode>('pretty');
  const [copied, setCopied] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const response = activeTab?.response;
  const assertions = activeTab?.assertions;

  const contentType = response ? detectContentType(response.headers) : 'text';

  const formattedBody = useMemo(() => {
    if (!response?.body) return '';

    if (contentType === 'json') {
      try {
        return JSON.stringify(JSON.parse(response.body), null, 2);
      } catch {
        return response.body;
      }
    }
    return response.body;
  }, [response?.body, contentType]);

  const compareData = useMemo(() => {
    const items = getCompareItems();
    if (items.length !== 2) return null;

    const [first, second] = items;
    const firstBody = first.response?.body || '';
    const secondBody = second.response?.body || '';

    const isJson = contentType === 'json';
    const changes = isJson ? diffJson(firstBody, secondBody) : diffLines(firstBody, secondBody);
    const stats = getDiffStats(changes);
    const html = renderDiffToHtml(changes);

    return { first, second, changes, stats, html };
  }, [compareItems, getCompareItems, contentType]);

  const handleCopyBody = async () => {
    if (!response?.body) return;
    await navigator.clipboard.writeText(formattedBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = async () => {
    if (!response) return;
    const data = {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      body: response.body,
      time: response.time,
      size: response.size,
    };
    window.electronAPI.writeFile(
      `response-${Date.now()}.json`,
      JSON.stringify(data, null, 2),
    );
  };

  const handleToggleCompare = () => {
    if (viewMode === 'compare') {
      setViewMode('pretty');
      clearCompareItems();
    } else {
      setViewMode('compare');
    }
  };

  if (!activeTab) {
    return (
      <div className="w-80 flex flex-col bg-[var(--bg-secondary)] border-l border-[var(--border-color)]">
        <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
          <p>选择一个请求查看响应</p>
        </div>
      </div>
    );
  }

  if (activeTab.loading) {
    return (
      <div className="w-80 flex flex-col bg-[var(--bg-secondary)] border-l border-[var(--border-color)]">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border-color)]">
          <RefreshCw size={16} className="text-[var(--accent)] animate-spin" />
          <span className="text-sm text-[var(--text-secondary)]">发送请求中...</span>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!response) {
    return (
      <div className="w-80 flex flex-col bg-[var(--bg-secondary)] border-l border-[var(--border-color)]">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border-color)]">
          <FileText size={16} className="text-[var(--text-muted)]" />
          <span className="text-sm text-[var(--text-secondary)]">响应</span>
        </div>
        <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
          <div className="text-center">
            <RefreshCw size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">点击发送按钮获取响应</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 flex flex-col bg-[var(--bg-secondary)] border-l border-[var(--border-color)]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-3">
          <span className={`font-mono font-bold ${getStatusColor(response.status)}`}>
            {response.status}
          </span>
          <span className="text-sm text-[var(--text-secondary)]">{response.statusText}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span>{formatTime(response.time)}</span>
          <span>{formatBytes(response.size)}</span>
        </div>
      </div>

      <div className="flex items-center gap-1 px-4 border-b border-[var(--border-color)]">
        {(['body', 'headers', 'cookies', 'assertions'] as ResponseTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`tab ${tab === t ? 'tab-active' : ''}`}
          >
            {t === 'body' && 'Body'}
            {t === 'headers' && 'Headers'}
            {t === 'cookies' && 'Cookies'}
            {t === 'assertions' && (
              <span className="flex items-center gap-1">
                Assertions
                {assertions && (
                  <span
                    className={`px-1.5 py-0.5 text-xs rounded ${
                      assertions.every((a) => a.passed)
                        ? 'bg-[var(--success)]/20 text-[var(--success)]'
                        : 'bg-[var(--error)]/20 text-[var(--error)]'
                    }`}
                  >
                    {assertions.filter((a) => a.passed).length}/{assertions.length}
                  </span>
                )}
              </span>
            )}
          </button>
        ))}

        <div className="flex-1" />

        {tab === 'body' && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              icon={<ArrowLeftRight size={14} />}
              onClick={handleToggleCompare}
              active={viewMode === 'compare'}
              title="对比响应"
            />
            <Button
              variant="ghost"
              size="icon"
              icon={copied ? <CheckCircle2 size={14} className="text-[var(--success)]" /> : <Copy size={14} />}
              onClick={handleCopyBody}
              title="复制响应体"
            />
            <Button
              variant="ghost"
              size="icon"
              icon={<Download size={14} />}
              onClick={handleExport}
              title="导出响应"
            />
          </div>
        )}
      </div>

      {tab === 'body' && viewMode === 'compare' && compareData && (
        <div className="flex items-center justify-between px-4 py-2 bg-[var(--bg-tertiary)] border-b border-[var(--border-color)]">
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[var(--success)]">+{compareData.stats.additions} 添加</span>
            <span className="text-[var(--error)]">-{compareData.stats.deletions} 删除</span>
          </div>
          <Button variant="ghost" size="sm" onClick={clearCompareItems}>
            清除对比
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        {tab === 'body' && (
          <ResponseBodyView
            response={response}
            contentType={contentType}
            formattedBody={formattedBody}
            viewMode={viewMode}
            compareData={compareData}
          />
        )}
        {tab === 'headers' && <HeadersView headers={response.headers} />}
        {tab === 'cookies' && <CookiesView headers={response.headers} />}
        {tab === 'assertions' && <AssertionsView assertions={assertions || []} />}
      </div>
    </div>
  );
}

interface ResponseBodyViewProps {
  response: ResponseData;
  contentType: string;
  formattedBody: string;
  viewMode: ViewMode;
  compareData: any;
}

function ResponseBodyView({
  response,
  contentType,
  formattedBody,
  viewMode,
  compareData,
}: ResponseBodyViewProps) {
  const extensions = useMemo(() => {
    if (contentType === 'json') return [json()];
    if (contentType === 'html') return [html()];
    if (contentType === 'xml') return [xml()];
    return [];
  }, [contentType]);

  if (viewMode === 'compare') {
    if (!compareData) {
      return (
        <div className="flex-1 flex items-center justify-center text-[var(--text-muted)] p-4">
          <div className="text-center">
            <ArrowLeftRight size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">从历史记录中选择两条响应进行对比</p>
            <p className="text-xs mt-1 text-[var(--text-muted)]">在历史记录中勾选两条记录</p>
          </div>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 bg-[var(--bg-tertiary)] text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">对比:</span>
            <span>{compareData.first.method} {compareData.first.url}</span>
            <span className="text-[var(--text-muted)]">vs</span>
            <span>{compareData.second.method} {compareData.second.url}</span>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 font-mono text-sm">
          <pre
            className="whitespace-pre-wrap break-all"
            dangerouslySetInnerHTML={{ __html: compareData.html }}
          />
        </div>
      </div>
    );
  }

  if (!response.body) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
        <p>响应体为空</p>
      </div>
    );
  }

  if (viewMode === 'raw') {
    return (
      <div className="h-full overflow-auto p-4">
        <pre className="whitespace-pre-wrap break-all font-mono text-sm text-[var(--text-primary)]">
          {response.body}
        </pre>
      </div>
    );
  }

  return (
    <div className="h-full">
      <CodeMirror
        value={formattedBody}
        extensions={extensions}
        readOnly
        theme="dark"
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLineGutter: true,
        }}
        className="h-full text-sm"
      />
    </div>
  );
}

function HeadersView({ headers }: { headers: Record<string, string> }) {
  const headerEntries = Object.entries(headers);

  if (headerEntries.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
        <p>无响应头</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-1 overflow-auto">
      {headerEntries.map(([key, value]) => (
        <div key={key} className="flex gap-3 py-1.5 border-b border-[var(--border-color)]/30 last:border-0">
          <span className="text-[var(--accent)] font-mono text-sm min-w-[180px] shrink-0">
            {key}
          </span>
          <span className="text-[var(--text-secondary)] font-mono text-sm break-all">
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}

function CookiesView({ headers }: { headers: Record<string, string> }) {
  const cookies = useMemo(() => {
    const setCookie = headers['set-cookie'] || headers['Set-Cookie'];
    if (!setCookie) return [];

    return setCookie.split(/,(?=\s*[^;]+=)/).map((cookie) => {
      const parts = cookie.split(';').map((p) => p.trim());
      const [name, ...valueParts] = parts[0].split('=');
      const value = valueParts.join('=');
      const attributes: Record<string, string> = {};

      parts.slice(1).forEach((part) => {
        const [key, val] = part.split('=');
        if (key) {
          attributes[key.trim().toLowerCase()] = val ? val.trim() : 'true';
        }
      });

      return { name, value, attributes };
    });
  }, [headers]);

  if (cookies.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
        <p>无 Cookies</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3 overflow-auto">
      {cookies.map((cookie, idx) => (
        <div
          key={idx}
          className="p-3 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-color)]"
        >
          <div className="flex gap-3 mb-2">
            <span className="text-[var(--accent)] font-mono text-sm font-medium">
              {cookie.name}
            </span>
            <span className="text-[var(--text-secondary)] font-mono text-sm break-all">
              {cookie.value}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(cookie.attributes).map(([key, value]) => (
              <span
                key={key}
                className="px-2 py-0.5 text-xs rounded bg-[var(--bg-primary)] text-[var(--text-muted)]"
              >
                {key}={value}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AssertionsView({ assertions }: { assertions: Assertion[] }) {
  if (assertions.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
        <p>暂无断言</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-2 overflow-auto">
      {assertions.map((assertion, idx) => (
        <div
          key={idx}
          className={`flex items-start gap-3 p-3 rounded-lg border ${
            assertion.passed
              ? 'bg-[var(--success)]/10 border-[var(--success)]/30'
              : 'bg-[var(--error)]/10 border-[var(--error)]/30'
          }`}
        >
          {assertion.passed ? (
            <CheckCircle2 size={16} className="text-[var(--success)] mt-0.5 shrink-0" />
          ) : (
            <XCircle size={16} className="text-[var(--error)] mt-0.5 shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm text-[var(--text-primary)]">
              {assertion.type} {assertion.operator} {assertion.expectedValue}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              实际值: {assertion.actualValue}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
