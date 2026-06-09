import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useEnvironmentStore } from '../../store/environment';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { KeyValueTable } from '../common/KeyValueTable';
import type { KeyValue } from '../../../types';

interface EnvironmentManagerProps {
  open: boolean;
  onClose: () => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function EnvironmentManager({ open, onClose }: EnvironmentManagerProps) {
  const { environments, createEnvironment, renameEnvironment, addVariable, updateVariable, deleteVariable } =
    useEnvironmentStore();
  const [activeTab, setActiveTab] = useState<string | null>(environments[0]?.id || null);

  const activeEnv = environments.find((e) => e.id === activeTab);

  const handleCreateEnvironment = () => {
    const name = prompt('输入环境名称');
    if (name?.trim()) {
      createEnvironment(name.trim());
      const newEnv = useEnvironmentStore.getState().environments.find((e) => e.name === name.trim());
      if (newEnv) {
        setActiveTab(newEnv.id);
      }
    }
  };

  const handleRenameEnvironment = (id: string, currentName: string) => {
    const name = prompt('输入新名称', currentName);
    if (name?.trim()) {
      renameEnvironment(id, name.trim());
    }
  };

  const handleVariablesChange = (data: KeyValue[]) => {
    if (!activeEnv) return;

    const existingIds = activeEnv.variables.map((v) => v.id);
    const newIds = data.map((v) => v.id);

    newIds.forEach((id) => {
      if (!existingIds.includes(id)) {
        const newVar = data.find((v) => v.id === id);
        if (newVar) {
          addVariable(activeEnv.id);
          const currentEnv = useEnvironmentStore.getState().environments.find((e) => e.id === activeEnv.id);
          const vars = currentEnv?.variables;
          const lastVar = vars?.[vars.length - 1];
          if (lastVar) {
            updateVariable(activeEnv.id, lastVar.id, { key: newVar.key, value: newVar.value });
          }
        }
      }
    });

    existingIds.forEach((id) => {
      if (!newIds.includes(id)) {
        deleteVariable(activeEnv.id, id);
      }
    });

    data.forEach((v) => {
      if (existingIds.includes(v.id)) {
        updateVariable(activeEnv.id, v.id, v);
      }
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="环境管理"
      size="lg"
      footer={
        <Button variant="primary" onClick={onClose}>
          完成
        </Button>
      }
    >
      <div className="flex gap-4 h-[400px]">
        <div className="w-[200px] border-r border-[var(--border-color)] pr-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-[var(--text-secondary)]">环境列表</span>
            <Button variant="ghost" size="icon" icon={<Plus size={14} />} onClick={handleCreateEnvironment} />
          </div>

          <div className="space-y-1">
            {environments.map((env) => (
              <div
                key={env.id}
                onClick={() => setActiveTab(env.id)}
                onDoubleClick={() => handleRenameEnvironment(env.id, env.name)}
                className={`flex items-center justify-between px-3 py-2 rounded cursor-pointer transition-colors group ${
                  activeTab === env.id
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      activeTab === env.id ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  <span className="text-sm truncate">{env.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  icon={<Trash2 size={12} />}
                  className="w-5 h-5 opacity-0 group-hover:opacity-100 hover:text-[var(--error)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`确定要删除环境 "${env.name}" 吗？`)) {
                      useEnvironmentStore.getState().deleteEnvironment(env.id);
                      if (activeTab === env.id) {
                        setActiveTab(environments[0]?.id || null);
                      }
                    }
                  }}
                />
              </div>
            ))}

            {environments.length === 0 && (
              <div className="text-center py-8 text-[var(--text-muted)] text-sm">
                暂无环境
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          {activeEnv ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-medium text-[var(--text-primary)]">{activeEnv.name}</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRenameEnvironment(activeEnv.id, activeEnv.name)}
                  >
                    重命名
                  </Button>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {activeEnv.variables.filter((v) => v.enabled && v.key).length} 个变量
                </span>
              </div>

              <div className="flex-1 overflow-y-auto">
                <KeyValueTable
                  data={activeEnv.variables}
                  onChange={handleVariablesChange}
                  placeholderKey="变量名"
                  placeholderValue="变量值"
                />
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--border-color)]">
                <p className="text-xs text-[var(--text-muted)]">
                  提示：在请求中使用 <code className="px-1.5 py-0.5 bg-[var(--bg-tertiary)] rounded text-[var(--accent)]">{'{{变量名}}'}</code> 引用环境变量
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  内置变量：<code className="px-1.5 py-0.5 bg-[var(--bg-tertiary)] rounded text-[var(--info)]">{'{$timestamp}'}</code>{' '}
                  <code className="px-1.5 py-0.5 bg-[var(--bg-tertiary)] rounded text-[var(--info)]">{'{$randomInt}'}</code>{' '}
                  <code className="px-1.5 py-0.5 bg-[var(--bg-tertiary)] rounded text-[var(--info)]">{'{$uuid}'}</code>
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
              请选择或创建一个环境
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
