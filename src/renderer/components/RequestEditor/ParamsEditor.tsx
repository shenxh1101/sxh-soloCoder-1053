import { KeyValueTable } from '../common/KeyValueTable';
import type { KeyValue } from '../../../types';

interface ParamsEditorProps {
  params: KeyValue[];
  onChange: (params: KeyValue[]) => void;
}

export function ParamsEditor({ params, onChange }: ParamsEditorProps) {
  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">查询参数 (Query Params)</h4>
        <p className="text-xs text-[var(--text-muted)] mb-3">
          参数会自动附加到 URL 后面。使用 <code className="px-1 bg-[var(--bg-tertiary)] rounded">{'{{变量}}'}</code> 引用环境变量。
        </p>
        <KeyValueTable
          data={params}
          onChange={onChange}
          placeholderKey="参数名"
          placeholderValue="参数值"
        />
      </div>
    </div>
  );
}
