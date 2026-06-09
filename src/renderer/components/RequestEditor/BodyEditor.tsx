import { useState, useEffect } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { html } from '@codemirror/lang-html';
import { xml } from '@codemirror/lang-xml';
import { KeyValueTable } from '../common/KeyValueTable';
import { Select } from '../common/Select';
import type { RequestBody, BodyType, RawType, KeyValue } from '../../../types';

interface BodyEditorProps {
  body: RequestBody;
  onChange: (body: RequestBody) => void;
}

const BODY_TYPES: { value: BodyType; label: string }[] = [
  { value: 'none', label: 'none' },
  { value: 'form-data', label: 'form-data' },
  { value: 'x-www-form-urlencoded', label: 'x-www-form-urlencoded' },
  { value: 'raw', label: 'raw' },
  { value: 'binary', label: 'binary' },
];

const RAW_TYPES: { value: RawType; label: string }[] = [
  { value: 'json', label: 'JSON' },
  { value: 'xml', label: 'XML' },
  { value: 'html', label: 'HTML' },
  { value: 'text', label: 'Text' },
];

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function BodyEditor({ body, onChange }: BodyEditorProps) {
  const [bodyType, setBodyType] = useState<BodyType>(body.type);
  const [rawType, setRawType] = useState<RawType>(body.rawType || 'json');

  useEffect(() => {
    setBodyType(body.type);
    setRawType(body.rawType || 'json');
  }, [body.type, body.rawType]);

  const handleTypeChange = (type: BodyType) => {
    setBodyType(type);
    const newBody: RequestBody = { type };

    if (type === 'raw') {
      newBody.rawType = rawType;
      newBody.raw = body.raw || '';
    } else if (type === 'form-data') {
      newBody.formData = body.formData?.length ? body.formData : [{ id: generateId(), key: '', value: '', enabled: true }];
    } else if (type === 'x-www-form-urlencoded') {
      newBody.urlencoded = body.urlencoded?.length ? body.urlencoded : [{ id: generateId(), key: '', value: '', enabled: true }];
    }

    onChange(newBody);
  };

  const handleRawTypeChange = (type: RawType) => {
    setRawType(type);
    onChange({ ...body, rawType: type });
  };

  const handleRawChange = (value: string) => {
    onChange({ ...body, raw: value });
  };

  const handleFormDataChange = (data: KeyValue[]) => {
    onChange({ ...body, formData: data });
  };

  const handleUrlEncodedChange = (data: KeyValue[]) => {
    onChange({ ...body, urlencoded: data });
  };

  const getEditorExtension = () => {
    switch (rawType) {
      case 'json':
        return [json()];
      case 'xml':
        return [xml()];
      case 'html':
        return [html()];
      default:
        return [];
    }
  };

  const formatJson = () => {
    if (body.raw && rawType === 'json') {
      try {
        const parsed = JSON.parse(body.raw);
        onChange({ ...body, raw: JSON.stringify(parsed, null, 2) });
      } catch {
        // Invalid JSON, ignore
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm text-[var(--text-secondary)]">Body 类型：</span>
        <div className="flex items-center gap-1 bg-[var(--bg-tertiary)] rounded p-1">
          {BODY_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => handleTypeChange(t.value)}
              className={`px-3 py-1 text-xs rounded transition-colors ${
                bodyType === t.value
                  ? 'bg-[var(--accent)] text-[var(--bg-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {bodyType === 'raw' && (
          <>
            <span className="text-[var(--text-muted)]">|</span>
            <div className="flex items-center gap-1 bg-[var(--bg-tertiary)] rounded p-1">
              {RAW_TYPES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => handleRawTypeChange(t.value)}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    rawType === t.value
                      ? 'bg-[var(--accent)] text-[var(--bg-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {rawType === 'json' && (
              <button
                onClick={formatJson}
                className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)]"
              >
                格式化 JSON
              </button>
            )}
          </>
        )}
      </div>

      {bodyType === 'none' && (
        <div className="text-center py-12 text-[var(--text-muted)]">
          <p>此请求没有请求体</p>
        </div>
      )}

      {bodyType === 'raw' && (
        <div className="h-[300px] border border-[var(--border-color)] rounded overflow-hidden">
          <CodeMirror
            value={body.raw || ''}
            height="300px"
            theme="dark"
            extensions={getEditorExtension()}
            onChange={handleRawChange}
            placeholder={`输入 ${rawType.toUpperCase()} 数据...`}
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              highlightActiveLine: true,
              foldGutter: true,
            }}
          />
        </div>
      )}

      {bodyType === 'form-data' && (
        <KeyValueTable
          data={body.formData || []}
          onChange={handleFormDataChange}
          placeholderKey="字段名"
          placeholderValue="字段值"
        />
      )}

      {bodyType === 'x-www-form-urlencoded' && (
        <KeyValueTable
          data={body.urlencoded || []}
          onChange={handleUrlEncodedChange}
          placeholderKey="字段名"
          placeholderValue="字段值"
        />
      )}

      {bodyType === 'binary' && (
        <div className="border-2 border-dashed border-[var(--border-color)] rounded-lg p-8 text-center">
          <p className="text-[var(--text-muted)] mb-2">选择文件</p>
          <input
            type="file"
            className="text-sm text-[var(--text-secondary)] file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-[var(--accent)] file:text-[var(--bg-primary)] hover:file:bg-[var(--accent-hover)] cursor-pointer"
          />
        </div>
      )}
    </div>
  );
}
