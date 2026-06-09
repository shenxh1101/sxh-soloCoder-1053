export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export type BodyType = 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';

export type RawType = 'json' | 'xml' | 'text' | 'html';

export interface RequestBody {
  type: BodyType;
  raw?: string;
  rawType?: RawType;
  formData?: KeyValue[];
  urlencoded?: KeyValue[];
}

export type AssertionType = 'status_code' | 'body_contains' | 'json_path' | 'header_exists' | 'response_time';

export type AssertionOperator = 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than';

export interface Assertion {
  id: string;
  type: AssertionType;
  operator: AssertionOperator;
  jsonPath?: string;
  expectedValue: string;
  actualValue?: string;
  passed?: boolean;
}

export interface RequestItem {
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

export interface FolderItem {
  id: string;
  name: string;
  type: 'folder';
  children: CollectionItem[];
  parentId: string | null;
  expanded?: boolean;
}

export type CollectionItem = RequestItem | FolderItem;

export interface Collection {
  id: string;
  name: string;
  items: CollectionItem[];
  createdAt: number;
  updatedAt: number;
}

export interface Environment {
  id: string;
  name: string;
  variables: KeyValue[];
  isDefault?: boolean;
}

export interface ResponseData {
  success: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
  error?: string;
}

export interface HistoryItem {
  id: string;
  collectionId: string;
  requestId: string;
  name: string;
  method: HttpMethod;
  url: string;
  request: RequestItem;
  response: ResponseData;
  createdAt: number;
  duration: number;
}

export interface TabItem {
  id: string;
  requestId: string;
  collectionId: string;
  savedRequest?: RequestItem;
  response?: ResponseData;
  assertions?: Assertion[];
  isDirty: boolean;
  loading?: boolean;
}

export type ResponseView = 'body' | 'headers' | 'cookies' | 'assertions' | 'compare';

export type ResponseFormat = 'json' | 'html' | 'xml' | 'text';
