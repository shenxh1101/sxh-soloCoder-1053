import { Plus, Trash2 } from 'lucide-react';
import type { KeyValue } from '../../../types';

interface KeyValueTableProps {
  data: KeyValue[];
  onChange: (data: KeyValue[]) => void;
  placeholderKey?: string;
  placeholderValue?: string;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function KeyValueTable({
  data,
  onChange,
  placeholderKey = 'Key',
  placeholderValue = 'Value',
}: KeyValueTableProps) {
  const addRow = () => {
    onChange([
      ...data,
      { id: generateId(), key: '', value: '', enabled: true },
    ]);
  };

  const removeRow = (id: string) => {
    onChange(data.filter((row) => row.id !== id));
  };

  const updateRow = (id: string, field: keyof KeyValue, value: string | boolean) => {
    onChange(
      data.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  return (
    <div className="w-full">
      <table className="w-full border-collapse">
        <thead>
          <tr className="text-left text-xs text-[var(--text-muted)] border-b border-[var(--border-color)]">
            <th className="py-2 px-2 w-10"></th>
            <th className="py-2 px-2">{placeholderKey}</th>
            <th className="py-2 px-2">{placeholderValue}</th>
            <th className="py-2 px-2 w-10"></th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={row.id}
              className="border-b border-[var(--border-color)]/50 hover:bg-[var(--bg-hover)]/30"
            >
              <td className="py-1.5 px-2">
                <input
                  type="checkbox"
                  checked={row.enabled}
                  onChange={(e) => updateRow(row.id, 'enabled', e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                />
              </td>
              <td className="py-1.5 px-2">
                <input
                  type="text"
                  value={row.key}
                  onChange={(e) => updateRow(row.id, 'key', e.target.value)}
                  placeholder={placeholderKey}
                  className="w-full bg-transparent border-b border-transparent hover:border-[var(--border-color)] focus:border-[var(--accent)] text-sm py-1 transition-colors"
                />
              </td>
              <td className="py-1.5 px-2">
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateRow(row.id, 'value', e.target.value)}
                  placeholder={placeholderValue}
                  className="w-full bg-transparent border-b border-transparent hover:border-[var(--border-color)] focus:border-[var(--accent)] text-sm py-1 transition-colors font-mono"
                />
              </td>
              <td className="py-1.5 px-2">
                <button
                  onClick={() => removeRow(row.id)}
                  className="w-8 h-8 flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--error)] hover:bg-[var(--error)]/10 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        onClick={addRow}
        className="mt-2 flex items-center gap-1.5 text-sm text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
      >
        <Plus size={14} />
        添加参数
      </button>
    </div>
  );
}
