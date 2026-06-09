import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Environment, KeyValue } from '../../types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

function createEmptyVariable(): KeyValue {
  return {
    id: generateId(),
    key: '',
    value: '',
    enabled: true,
  };
}

interface EnvironmentStore {
  environments: Environment[];
  activeEnvironmentId: string | null;
  showManager: boolean;

  createEnvironment: (name: string) => void;
  deleteEnvironment: (id: string) => void;
  renameEnvironment: (id: string, name: string) => void;
  setActiveEnvironment: (id: string | null) => void;
  setShowManager: (show: boolean) => void;

  addVariable: (envId: string) => void;
  updateVariable: (envId: string, variableId: string, updates: Partial<KeyValue>) => void;
  deleteVariable: (envId: string, variableId: string) => void;

  getActiveVariables: () => Record<string, string>;
  getVariableValue: (key: string) => string | undefined;
  loadFromStore: (environments: Environment[], activeId: string | null) => void;
}

const getInitialEnvironments = (): Environment[] => {
  const devEnv: Environment = {
    id: generateId(),
    name: '开发环境',
    isDefault: true,
    variables: [
      { id: generateId(), key: 'base_url', value: 'https://jsonplaceholder.typicode.com', enabled: true },
      { id: generateId(), key: 'api_key', value: 'dev-api-key-12345', enabled: true },
    ],
  };

  const testEnv: Environment = {
    id: generateId(),
    name: '测试环境',
    variables: [
      { id: generateId(), key: 'base_url', value: 'https://jsonplaceholder.typicode.com', enabled: true },
    ],
  };

  return [devEnv, testEnv];
};

export const useEnvironmentStore = create<EnvironmentStore>()(
  persist(
    (set, get) => ({
      environments: getInitialEnvironments(),
      activeEnvironmentId: getInitialEnvironments()[0]?.id || null,
      showManager: false,

      createEnvironment: (name: string) => {
        const newEnv: Environment = {
          id: generateId(),
          name,
          variables: [createEmptyVariable()],
        };
        set((state) => ({
          environments: [...state.environments, newEnv],
          activeEnvironmentId: state.activeEnvironmentId || newEnv.id,
        }));
      },

      deleteEnvironment: (id: string) => {
        set((state) => ({
          environments: state.environments.filter((e) => e.id !== id),
          activeEnvironmentId: state.activeEnvironmentId === id
            ? state.environments.find((e) => e.id !== id)?.id || null
            : state.activeEnvironmentId,
        }));
      },

      renameEnvironment: (id: string, name: string) => {
        set((state) => ({
          environments: state.environments.map((e) =>
            e.id === id ? { ...e, name } : e
          ),
        }));
      },

      setActiveEnvironment: (id: string | null) => {
        set({ activeEnvironmentId: id });
      },

      setShowManager: (show: boolean) => {
        set({ showManager: show });
      },

      addVariable: (envId: string) => {
        set((state) => ({
          environments: state.environments.map((e) =>
            e.id === envId
              ? { ...e, variables: [...e.variables, createEmptyVariable()] }
              : e
          ),
        }));
      },

      updateVariable: (envId: string, variableId: string, updates: Partial<KeyValue>) => {
        set((state) => ({
          environments: state.environments.map((e) =>
            e.id === envId
              ? {
                  ...e,
                  variables: e.variables.map((v) =>
                    v.id === variableId ? { ...v, ...updates } : v
                  ),
                }
              : e
          ),
        }));
      },

      deleteVariable: (envId: string, variableId: string) => {
        set((state) => ({
          environments: state.environments.map((e) =>
            e.id === envId
              ? { ...e, variables: e.variables.filter((v) => v.id !== variableId) }
              : e
          ),
        }));
      },

      getActiveVariables: (): Record<string, string> => {
        const state = get();
        const activeEnv = state.environments.find((e) => e.id === state.activeEnvironmentId);
        if (!activeEnv) return {};

        const vars: Record<string, string> = {};
        activeEnv.variables.forEach((v) => {
          if (v.enabled && v.key) {
            vars[v.key] = v.value;
          }
        });
        return vars;
      },

      getVariableValue: (key: string): string | undefined => {
        const vars = get().getActiveVariables();
        return vars[key];
      },

      loadFromStore: (environmentsData: Environment[], activeId: string | null) => {
        set({
          environments: environmentsData,
          activeEnvironmentId: activeId,
        });
      },
    }),
    {
      name: 'apidebug-environments',
      partialize: (state) => ({
        environments: state.environments,
        activeEnvironmentId: state.activeEnvironmentId,
      }),
    }
  )
);

useEnvironmentStore.subscribe(
  (state) => {
    try {
      window.electronAPI.storeSet('environments', state.environments);
      window.electronAPI.storeSet('activeEnvironmentId', state.activeEnvironmentId);
    } catch (e) {
      console.error('Failed to sync environments:', e);
    }
  }
);
