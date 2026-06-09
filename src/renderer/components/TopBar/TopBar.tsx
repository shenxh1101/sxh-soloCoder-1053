import { History, Settings, Zap } from 'lucide-react';
import { useHistoryStore } from '../../store/history';
import { useEnvironmentStore } from '../../store/environment';
import { EnvironmentSelector } from './EnvironmentSelector';
import { Button } from '../common/Button';

export function TopBar() {
  const { togglePanel } = useHistoryStore();
  const { setShowManager } = useEnvironmentStore();

  return (
    <div className="h-12 bg-[var(--bg-secondary)] border-b border-[var(--border-color)] flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent)] to-[var(--info)] flex items-center justify-center">
            <Zap size={18} className="text-[var(--bg-primary)]" />
          </div>
          <span className="font-bold text-[var(--text-primary)] text-lg">ApiDebug</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <EnvironmentSelector />
        <Button
          variant="ghost"
          size="icon"
          icon={<History size={18} />}
          onClick={togglePanel}
          title="历史记录"
        />
        <Button
          variant="ghost"
          size="icon"
          icon={<Settings size={18} />}
          onClick={() => setShowManager(true)}
          title="环境管理"
        />
      </div>
    </div>
  );
}
