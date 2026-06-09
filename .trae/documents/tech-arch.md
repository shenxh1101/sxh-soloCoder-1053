## 1. 架构设计

```mermaid
graph TD
    A["Electron 主进程"] --> B["Vite + React 渲染进程"]
    A --> C["Node.js net/http 模块"]
    A --> D["electron-store 本地存储"]
    B --> E["Zustand 状态管理"]
    B --> F["UI 组件层"]
    F --> F1["集合侧边栏"]
    F --> F2["请求编辑器"]
    F --> F3["响应面板"]
    F --> F4["环境切换器"]
    F --> F5["历史面板"]
    E --> G["业务逻辑层"]
    G --> G1["发送请求服务"]
    G --> G2["变量解析服务"]
    G --> G3["断言执行服务"]
    G --> G4["导出服务"]
    C --> G1
    D --> G
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **桌面容器**：Electron@28 + electron-vite
- **状态管理**：Zustand@4
- **样式方案**：TailwindCSS@3
- **代码编辑器**：@uiw/react-codemirror@4 (轻量、无需额外配置)
- **HTTP 客户端**：Electron 主进程 net 模块（绕过 CORS 限制）
- **本地存储**：electron-store@8
- **图标库**：lucide-react@0.294
- **差异对比**：diff@5
- **JSON 格式化**：内置 JSON.stringify + 自定义高亮

## 3. 目录结构

```
src/
├── main/                 # Electron 主进程
│   ├── index.ts         # 主进程入口
│   ├── ipc.ts           # IPC 通信处理
│   └── request.ts       # HTTP 请求处理
├── renderer/            # 渲染进程
│   ├── main.tsx         # React 入口
│   ├── App.tsx          # 根组件
│   ├── store/           # Zustand 状态
│   │   ├── collection.ts
│   │   ├── environment.ts
│   │   ├── history.ts
│   │   └── request.ts
│   ├── components/      # UI 组件
│   │   ├── Sidebar/
│   │   ├── RequestEditor/
│   │   ├── ResponsePanel/
│   │   ├── Environment/
│   │   ├── History/
│   │   └── common/
│   ├── services/        # 业务服务
│   │   ├── requestService.ts
│   │   ├── variableService.ts
│   │   ├── assertService.ts
│   │   └── exportService.ts
│   ├── types/           # TypeScript 类型定义
│   │   └── index.ts
│   ├── utils/           # 工具函数
│   │   ├── format.ts
│   │   └── diff.ts
│   └── styles/          # 全局样式
│       └── globals.css
└── shared/              # 主进程与渲染进程共享类型
    └── ipcTypes.ts
```

## 4. 数据模型定义

### 4.1 TypeScript 类型定义

```typescript
// 请求方法
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

// 键值对
interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

// 请求体类型
type BodyType = 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';

// 请求体
interface RequestBody {
  type: BodyType;
  raw?: string;
  rawType?: 'json' | 'xml' | 'text' | 'html';
  formData?: KeyValue[];
  urlencoded?: KeyValue[];
}

// 断言
interface Assertion {
  id: string;
  type: 'status_code' | 'body_contains' | 'json_path' | 'header_exists' | 'response_time';
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than';
  expectedValue: string;
  actualValue?: string;
  passed?: boolean;
}

// 请求项
interface RequestItem {
  id: string;
  name: string;
  type: 'request';
  method: HttpMethod;
  url: string;
  params: KeyValue[];
  headers: KeyValue[];
  body: RequestBody;
  assertions: Assertion[];
  parentId: string | null;
}

// 文件夹
interface FolderItem {
  id: string;
  name: string;
  type: 'folder';
  children: CollectionItem[];
  parentId: string | null;
  expanded?: boolean;
}

// 集合项（请求或文件夹）
type CollectionItem = RequestItem | FolderItem;

// 集合
interface Collection {
  id: string;
  name: string;
  items: CollectionItem[];
  createdAt: number;
  updatedAt: number;
}

// 环境变量
interface Environment {
  id: string;
  name: string;
  variables: KeyValue[];
  isDefault?: boolean;
}

// 历史记录
interface HistoryItem {
  id: string;
  request: RequestItem;
  response: ResponseData;
  timestamp: number;
  duration: number;
}

// 响应数据
interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
}

// 标签页
interface TabItem {
  id: string;
  requestId: string;
  collectionId: string;
  response?: ResponseData;
  assertions?: Assertion[];
  isDirty: boolean;
}
```

### 4.2 ER 图

```mermaid
erDiagram
    COLLECTION ||--o{ FOLDER : contains
    COLLECTION ||--o{ REQUEST : contains
    FOLDER ||--o{ FOLDER : contains
    FOLDER ||--o{ REQUEST : contains
    REQUEST ||--o{ PARAM : has
    REQUEST ||--o{ HEADER : has
    REQUEST ||--o{ ASSERTION : has
    REQUEST ||--|| BODY : has
    ENVIRONMENT ||--o{ VARIABLE : has
    HISTORY ||--|| REQUEST : references
    HISTORY ||--|| RESPONSE : has
```

## 5. 核心模块与 API 设计

### 5.1 IPC 通信接口

```typescript
// 发送请求
interface SendRequestArgs {
  method: HttpMethod;
  url: string;
  headers: Record<string, string>;
  body?: string;
  timeout?: number;
}

interface SendResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
}

// 主进程 API
window.electronAPI = {
  sendRequest: (args: SendRequestArgs) => Promise<SendResponse>,
  readFile: (path: string) => Promise<string>,
  writeFile: (path: string, data: string) => Promise<void>,
  showSaveDialog: (options: object) => Promise<string | null>,
  showOpenDialog: (options: object) => Promise<string | null>,
};
```

### 5.2 状态管理 Actions

```typescript
// Collection Store
interface CollectionStore {
  collections: Collection[];
  activeCollectionId: string | null;
  createCollection: (name: string) => void;
  deleteCollection: (id: string) => void;
  renameCollection: (id: string, name: string) => void;
  addRequest: (collectionId: string, parentId: string | null, request: Partial<RequestItem>) => void;
  updateRequest: (collectionId: string, requestId: string, updates: Partial<RequestItem>) => void;
  deleteRequest: (collectionId: string, requestId: string) => void;
  addFolder: (collectionId: string, parentId: string | null, name: string) => void;
  toggleFolder: (collectionId: string, folderId: string) => void;
  exportCollection: (id: string) => Promise<void>;
}

// Request Store
interface RequestStore {
  tabs: TabItem[];
  activeTabId: string | null;
  openTab: (collectionId: string, requestId: string) => void;
  closeTab: (tabId: string) => void;
  activateTab: (tabId: string) => void;
  updateTabRequest: (tabId: string, updates: Partial<RequestItem>) => void;
  setTabResponse: (tabId: string, response: ResponseData) => void;
  setTabDirty: (tabId: string, dirty: boolean) => void;
}
```

## 6. 关键技术实现要点

### 6.1 变量解析引擎
- 支持 `{{variable}}` 语法
- 解析顺序：当前环境变量 → 全局变量 → 内置变量（$timestamp, $randomInt）
- 递归解析支持变量嵌套引用

### 6.2 请求发送流程
1. 渲染进程收集请求参数
2. 调用变量解析服务替换 URL、Headers、Body 中的变量
3. 通过 IPC 发送到主进程
4. 主进程使用 `net` 模块发送请求（绕过 CORS）
5. 主进程收集响应数据并返回
6. 渲染进程处理响应、执行断言、保存历史

### 6.3 响应对比
- 使用 `diff` 库计算两个响应体的差异
- 支持行级差异高亮显示
- 支持字符级差异对比

### 6.4 持久化方案
- 使用 electron-store 存储集合、环境、历史记录
- 数据自动保存，无需手动操作
- 支持导出/导入集合为 JSON 文件
