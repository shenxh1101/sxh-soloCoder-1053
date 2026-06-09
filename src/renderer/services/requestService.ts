import { useRequestStore } from '../store/request';
import { useHistoryStore } from '../store/history';
import { resolveRequestVariables, buildUrlWithParams, buildHeaders, buildBody } from './variableService';
import { runAssertions } from './assertService';
import type { RequestItem, ResponseData } from '../../types';

export async function sendRequest(tabId: string): Promise<void> {
  const requestStore = useRequestStore.getState();
  const tab = requestStore.tabs.find((t) => t.id === tabId);
  if (!tab) return;

  const request = requestStore.getTabRequest(tabId);
  if (!request) return;

  useRequestStore.getState().setTabLoading(tabId, true);

  try {
    const resolvedRequest = resolveRequestVariables(request);

    const url = buildUrlWithParams(resolvedRequest.url, resolvedRequest.params);
    const headers = buildHeaders(resolvedRequest.headers);
    const body = buildBody(resolvedRequest.body, headers);

    const response = await window.electronAPI.sendRequest({
      method: resolvedRequest.method,
      url,
      headers,
      body,
      timeout: 30000,
    });

    const responseData: ResponseData = {
      success: response.success,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      body: response.body,
      size: response.size,
      time: response.time,
      error: response.error,
    };

    const assertions = runAssertions(request.assertions, responseData);

    useRequestStore.getState().setTabResponse(tabId, responseData, assertions);
    useRequestStore.getState().setTabDirty(tabId, false);

    useHistoryStore.getState().addHistory({
      collectionId: tab.collectionId,
      requestId: tab.requestId,
      name: request.name,
      method: request.method,
      url: request.url,
      request: resolvedRequest,
      response: responseData,
      duration: responseData.time,
    });
  } catch (error) {
    const errorResponse: ResponseData = {
      success: false,
      status: 0,
      statusText: '请求失败',
      headers: {},
      body: error instanceof Error ? error.message : String(error),
      size: 0,
      time: 0,
      error: error instanceof Error ? error.message : String(error),
    };

    useRequestStore.getState().setTabResponse(tabId, errorResponse, []);
  } finally {
    useRequestStore.getState().setTabLoading(tabId, false);
  }
}

export function copyRequestAsCurl(request: RequestItem): string {
  const resolvedRequest = resolveRequestVariables(request);
  const url = buildUrlWithParams(resolvedRequest.url, resolvedRequest.params);
  const headers = buildHeaders(resolvedRequest.headers);
  const body = buildBody(resolvedRequest.body, headers);

  let curl = `curl -X ${resolvedRequest.method} "${url}"`;

  Object.entries(headers).forEach(([key, value]) => {
    curl += ` \\\n  -H "${key}: ${value}"`;
  });

  if (body) {
    const escapedBody = body.replace(/"/g, '\\"');
    curl += ` \\\n  -d "${escapedBody}"`;
  }

  return curl;
}
