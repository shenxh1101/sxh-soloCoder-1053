export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - timestamp;

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return '昨天 ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }

  return date.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatJson(json: string): string {
  try {
    const parsed = JSON.parse(json);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return json;
  }
}

export function getStatusColor(status: number): string {
  if (status === 0) return 'text-gray-500';
  if (status < 200) return 'text-blue-400';
  if (status < 300) return 'text-green-400';
  if (status < 400) return 'text-yellow-400';
  if (status < 500) return 'text-orange-400';
  return 'text-red-400';
}

export function getStatusBgColor(status: number): string {
  if (status === 0) return 'bg-gray-500/20';
  if (status < 200) return 'bg-blue-500/20';
  if (status < 300) return 'bg-green-500/20';
  if (status < 400) return 'bg-yellow-500/20';
  if (status < 500) return 'bg-orange-500/20';
  return 'bg-red-500/20';
}

export function getMethodColor(method: string): string {
  switch (method) {
    case 'GET':
      return 'text-green-400';
    case 'POST':
      return 'text-yellow-400';
    case 'PUT':
      return 'text-blue-400';
    case 'DELETE':
      return 'text-red-400';
    case 'PATCH':
      return 'text-purple-400';
    case 'HEAD':
      return 'text-gray-400';
    case 'OPTIONS':
      return 'text-cyan-400';
    default:
      return 'text-gray-400';
  }
}

export function getMethodBgColor(method: string): string {
  switch (method) {
    case 'GET':
      return 'bg-green-500/10';
    case 'POST':
      return 'bg-yellow-500/10';
    case 'PUT':
      return 'bg-blue-500/10';
    case 'DELETE':
      return 'bg-red-500/10';
    case 'PATCH':
      return 'bg-purple-500/10';
    case 'HEAD':
      return 'bg-gray-500/10';
    case 'OPTIONS':
      return 'bg-cyan-500/10';
    default:
      return 'bg-gray-500/10';
  }
}

export function isJson(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

export function detectContentType(headers: Record<string, string>, body?: string): 'json' | 'html' | 'xml' | 'text' {
  const contentType = headers['content-type'] || headers['Content-Type'] || '';

  if (contentType.includes('application/json')) return 'json';
  if (contentType.includes('text/html')) return 'html';
  if (contentType.includes('application/xml') || contentType.includes('text/xml')) return 'xml';

  if (body) {
    const trimmed = body.trim();
    if (trimmed) {
      if ((trimmed.startsWith('{') || trimmed.startsWith('[')) && isJson(trimmed)) return 'json';
      if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) return 'html';
      if (trimmed.startsWith('<?xml') || trimmed.startsWith('<')) return 'xml';
    }
  }

  return 'text';
}
