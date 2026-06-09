import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Settings, Trash2 } from 'lucide-react';
import { useEnvironmentStore } from '../../store/environment';
import { EnvironmentManager } from '../Environment/EnvironmentManager';
import { Button } from '../common/Button';

export function EnvironmentSelector() {
  const { environments, activeEnvironmentId, setActiveEnvironment, setShowManager, showManager } =
    useEnvironmentStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeEnv = environments.find((e) => e.id === activeEnvironmentId);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="secondary"
        size="sm"
        icon={<Settings size={14} className="text-[var(--accent)]" />}
        onClick={() => setShowDropdown(!showDropdown)}
        className="min-w-[140px] justify-between"
      >
        <span className="truncate">{activeEnv?.name || '无环境'}</span>
        <ChevronDown size={14} className={`transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
      </Button>

      {showDropdown && (
        <div className="absolute top-full right-0 mt-1 w-[200px] bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded shadow-xl z-50 animate-fade-in">
          <div className="p-2 border-b border-[var(--border-color)]">
            <p className="text-xs text-[var(--text-muted)] px-2 py-1">选择环境</p>
          </div>

          <div className="max-h-[200px] overflow-y-auto p-1">
            <button
              onClick={() => {
                setActiveEnvironment(null);
                setShowDropdown(false);
              }}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors ${
                activeEnvironmentId === null
                  ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${activeEnvironmentId === null ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'}`} />
              无环境
            </button>

            {environments.map((env) => (
              <button
                key={env.id}
                onClick={() => {
                  setActiveEnvironment(env.id);
                  setShowDropdown(false);
                }}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-sm transition-colors group ${
                  activeEnvironmentId === env.id
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      activeEnvironmentId === env.id ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  {env.name}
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
                    }
                  }}
                />
              </button>
            ))}
          </div>

          <div className="p-2 border-t border-[var(--border-color)] flex flex-col gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => {
                const name = prompt('输入环境名称');
                if (name?.trim()) {
                  useEnvironmentStore.getState().createEnvironment(name.trim());
                }
              }}
              className="justify-start w-full"
            >
              新建环境
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Settings size={14} />}
              onClick={() => {
                setShowDropdown(false);
                setShowManager(true);
              }}
              className="justify-start w-full"
            >
              管理环境
            </Button>
          </div>
        </div>
      )}

      <EnvironmentManager open={showManager} onClose={() => setShowManager(false)} />
    </div>
  );
}
