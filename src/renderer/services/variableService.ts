import { useEnvironmentStore } from '../store/environment';
import type { KeyValue, RequestItem } from '../../types';

function resolveBuiltinVariable(name: string): string | null {
  switch (name) {
    case '$timestamp':
      return Math.floor(Date.now() / 1000).toString();
    case '$randomInt':
      return Math.floor(Math.random() * 1000000).toString();
    case '$uuid':
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    case '$date':
      return new Date().toISOString().split('T')[0];
    case '$datetime':
      return new Date().toISOString();
    default:
      return null;
  }
}

export function resolveVariables(input: string, variables: Record<string, string>): string {
  if (!input) return input;

  const variablePattern = /\{\{\s*([^{}]+?)\s*\}\}/g;
  let result = input;
  let maxIterations = 10;

  while (variablePattern.test(result) && maxIterations > 0) {
    result = result.replace(variablePattern, (match, varName) => {
      const trimmedName = varName.trim();

      const builtin = resolveBuiltinVariable(trimmedName);
      if (builtin !== null) {
        return builtin;
      }

      if (variables[trimmedName] !== undefined) {
        return variables[trimmedName];
      }

      return match;
    });
    maxIterations--;
  }

  return result;
}

export function resolveRequestVariables(request: RequestItem): RequestItem {
  const variables = useEnvironmentStore.getState().getActiveVariables();

  const resolveParams = (params: KeyValue[]): KeyValue[] =>
    params.map((p) => ({
      ...p,
      key: resolveVariables(p.key, variables),
      value: resolveVariables(p.value, variables),
    }));

  const resolveHeaders = (headers: KeyValue[]): KeyValue[] =>
    headers.map((h) => ({
      ...h,
      key: resolveVariables(h.key, variables),
      value: resolveVariables(h.value, variables),
    }));

  let resolvedBody = { ...request.body };
  if (resolvedBody.type === 'raw' && resolvedBody.raw) {
    resolvedBody.raw = resolveVariables(resolvedBody.raw, variables);
  }
  if (resolvedBody.type === 'form-data' && resolvedBody.formData) {
    resolvedBody.formData = resolveParams(resolvedBody.formData);
  }
  if (resolvedBody.type === 'x-www-form-urlencoded' && resolvedBody.urlencoded) {
    resolvedBody.urlencoded = resolveParams(resolvedBody.urlencoded);
  }

  return {
    ...request,
    url: resolveVariables(request.url, variables),
    params: resolveParams(request.params),
    headers: resolveHeaders(request.headers),
    body: resolvedBody,
  };
}

export function buildUrlWithParams(url: string, params: KeyValue[]): string {
  const enabledParams = params.filter((p) => p.enabled && p.key);
  if (enabledParams.length === 0) return url;

  const urlObj = new URL(url);
  enabledParams.forEach((p) => {
    urlObj.searchParams.append(p.key, p.value);
  });

  return urlObj.toString();
}

export function buildHeaders(headers: KeyValue[]): Record<string, string> {
  const result: Record<string, string> = {};
  headers
    .filter((h) => h.enabled && h.key)
    .forEach((h) => {
      result[h.key] = h.value;
    });
  return result;
}

export function buildBody(body: RequestItem['body'], headers: Record<string, string>): string | undefined {
  switch (body.type) {
    case 'none':
      return undefined;

    case 'raw':
      return body.raw;

    case 'form-data':
      if (!body.formData) return undefined;
      return body.formData
        .filter((f) => f.enabled && f.key)
        .map((f) => `${encodeURIComponent(f.key)}=${encodeURIComponent(f.value)}`)
        .join('&');

    case 'x-www-form-urlencoded':
      if (!body.urlencoded) return undefined;
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      return body.urlencoded
        .filter((f) => f.enabled && f.key)
        .map((f) => `${encodeURIComponent(f.key)}=${encodeURIComponent(f.value)}`)
        .join('&');

    default:
      return undefined;
  }
}
