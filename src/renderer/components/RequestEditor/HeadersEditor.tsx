import { KeyValueTable } from '../common/KeyValueTable';
import type { KeyValue } from '../../../types';

interface HeadersEditorProps {
  headers: KeyValue[];
  onChange: (headers: KeyValue[]) => void;
}

const COMMON_HEADERS = [
  { key: 'Content-Type', value: 'application/json' },
  { key: 'Authorization', value: 'Bearer {{token}}' },
  { key: 'Accept', value: 'application/json' },
  { key: 'User-Agent', value: 'ApiDebug/1.0' },
];

export function HeadersEditor({ headers, onChange }: HeadersEditorProps) {
  const addCommonHeader = (key: string, value: string) => {
    const exists = headers.some((h) => h.key.toLowerCase() === key.toLowerCase());
    if (exists) return;

    onChange([
      ...headers,
      {
        id: Math.random().toString(36).substring(2, 15),
        key,
        value,
        enabled: true,
      },
    ]);
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-medium text-[var(--text-secondary)]">请求头 (Headers)</h4>
          <div className="flex items-center gap-1">
            <span className="text-xs text-[var(--text-muted)]">常用：</span>
            {COMMON_HEADERS.map((h) => (
              <button
                key={h.key}
                onClick={() => addCommonHeader(h.key, h.value)}
                className="text-xs px-2 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
              >
                {h.key}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)] mb-3">
          设置请求头信息。使用 <code className="px-1 bg-[var(--bg-tertiary)] rounded">{'{{变量}}'}</code> 引用环境变量。
        </p>
        <KeyValueTable
          data={headers}
          onChange={onChange}
          placeholderKey="Header 名"
          placeholderValue="Header 值"
        />
      </div>
    </div>
  );
}
