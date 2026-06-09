import { Plus, Trash2, GripVertical } from 'lucide-react';
import { Select } from '../common/Select';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import type { Assertion, AssertionType, AssertionOperator } from '../../../types';

interface AssertionsEditorProps {
  assertions: Assertion[];
  onChange: (assertions: Assertion[]) => void;
}

const ASSERTION_TYPES: { value: AssertionType; label: string; description: string }[] = [
  { value: 'status_code', label: '状态码', description: '验证响应状态码' },
  { value: 'body_contains', label: '响应体包含', description: '验证响应体包含指定内容' },
  { value: 'json_path', label: 'JSON 路径', description: '验证 JSON 路径的值' },
  { value: 'header_exists', label: '响应头存在', description: '验证指定响应头存在' },
  { value: 'response_time', label: '响应时间', description: '验证响应时间小于指定值' },
];

const OPERATORS_BY_TYPE: Record<AssertionType, { value: AssertionOperator; label: string }[]> = {
  status_code: [
    { value: 'equals', label: '等于' },
    { value: 'not_equals', label: '不等于' },
  ],
  body_contains: [
    { value: 'contains', label: '包含' },
    { value: 'not_contains', label: '不包含' },
  ],
  json_path: [
    { value: 'equals', label: '等于' },
    { value: 'not_equals', label: '不等于' },
  ],
  header_exists: [
    { value: 'equals', label: '存在' },
  ],
  response_time: [
    { value: 'less_than', label: '小于' },
    { value: 'greater_than', label: '大于' },
  ],
};

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function AssertionsEditor({ assertions, onChange }: AssertionsEditorProps) {
  const addAssertion = () => {
    const newAssertion: Assertion = {
      id: generateId(),
      type: 'status_code',
      operator: 'equals',
      expectedValue: '200',
    };
    onChange([...assertions, newAssertion]);
  };

  const updateAssertion = (id: string, updates: Partial<Assertion>) => {
    onChange(
      assertions.map((a) => {
        if (a.id === id) {
          const updated = { ...a, ...updates };
          if (updates.type) {
            updated.operator = OPERATORS_BY_TYPE[updates.type][0].value;
            if (updates.type === 'status_code') {
              updated.expectedValue = '200';
            } else if (updates.type === 'response_time') {
              updated.expectedValue = '2000';
            } else {
              updated.expectedValue = '';
            }
          }
          return updated;
        }
        return a;
      })
    );
  };

  const removeAssertion = (id: string) => {
    onChange(assertions.filter((a) => a.id !== id));
  };

  const getPlaceholder = (type: AssertionType): string => {
    switch (type) {
      case 'status_code':
        return '例如：200';
      case 'body_contains':
        return '要搜索的文本';
      case 'json_path':
        return '例如：$.data.id';
      case 'header_exists':
        return '例如：Content-Type';
      case 'response_time':
        return '毫秒数，例如：2000';
      default:
        return '期望值';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-medium text-[var(--text-secondary)]">断言 (Assertions)</h4>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            添加断言以自动验证响应结果。每次请求发送后会自动执行断言。
          </p>
        </div>
        <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={addAssertion}>
          添加断言
        </Button>
      </div>

      {assertions.length === 0 ? (
        <div className="text-center py-12 text-[var(--text-muted)] border border-dashed border-[var(--border-color)] rounded-lg">
          <p className="mb-2">暂无断言</p>
          <button
            onClick={addAssertion}
            className="text-sm text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            + 添加第一个断言
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {assertions.map((assertion, index) => (
            <div
              key={assertion.id}
              className="flex items-center gap-3 p-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded group hover:border-[var(--border-active)] transition-colors"
            >
              <GripVertical size={16} className="text-[var(--text-muted)] cursor-grab" />

              <span className="text-xs text-[var(--text-muted)] font-mono w-6">{index + 1}.</span>

              <Select
                value={assertion.type}
                onChange={(e) => updateAssertion(assertion.id, { type: e.target.value as AssertionType })}
                className="w-[140px] text-sm"
              >
                {ASSERTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value} className="bg-[var(--bg-secondary)]">
                    {t.label}
                  </option>
                ))}
              </Select>

              <Select
                value={assertion.operator}
                onChange={(e) => updateAssertion(assertion.id, { operator: e.target.value as AssertionOperator })}
                className="w-[100px] text-sm"
              >
                {OPERATORS_BY_TYPE[assertion.type].map((op) => (
                  <option key={op.value} value={op.value} className="bg-[var(--bg-secondary)]">
                    {op.label}
                  </option>
                ))}
              </Select>

              {assertion.type === 'json_path' ? (
                <>
                  <Input
                    value={assertion.jsonPath || ''}
                    onChange={(e) => updateAssertion(assertion.id, { jsonPath: e.target.value })}
                    placeholder="JSON 路径，例如：$.id"
                    className="w-[200px] text-sm font-mono"
                  />
                  <Input
                    value={assertion.expectedValue}
                    onChange={(e) => updateAssertion(assertion.id, { expectedValue: e.target.value })}
                    placeholder="期望值"
                    className="flex-1 text-sm font-mono"
                  />
                </>
              ) : (
                <Input
                  value={assertion.expectedValue}
                  onChange={(e) => updateAssertion(assertion.id, { expectedValue: e.target.value })}
                  placeholder={getPlaceholder(assertion.type)}
                  className="flex-1 text-sm font-mono"
                />
              )}

              {assertion.passed !== undefined && (
                <span
                  className={`text-xs px-2 py-1 rounded font-medium ${
                    assertion.passed
                      ? 'bg-[var(--success)]/20 text-[var(--success)]'
                      : 'bg-[var(--error)]/20 text-[var(--error)]'
                  }`}
                >
                  {assertion.passed ? '通过' : '失败'}
                </span>
              )}

              <Button
                variant="ghost"
                size="icon"
                icon={<Trash2 size={14} />}
                onClick={() => removeAssertion(assertion.id)}
                className="opacity-0 group-hover:opacity-100 hover:text-[var(--error)]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
