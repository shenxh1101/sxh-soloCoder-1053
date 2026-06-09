import { net } from 'electron';
import type { SendRequestArgs, SendResponse } from '../shared/ipcTypes';

export async function sendHttpRequest(args: SendRequestArgs): Promise<SendResponse> {
  const { method, url, headers, body, timeout = 30000 } = args;

  return new Promise((resolve) => {
    const startTime = Date.now();
    let responseData = '';
    const responseHeaders: Record<string, string> = {};

    try {
      const request = net.request({
        method,
        url,
        headers,
      });

      (request as any).setTimeout(timeout);

      request.on('response', (response: any) => {
        Object.keys(response.headers).forEach((key) => {
          const value = response.headers[key];
          if (value !== undefined) {
            responseHeaders[key] = Array.isArray(value) ? value.join(', ') : value;
          }
        });

        response.on('data', (chunk: Buffer) => {
          responseData += chunk.toString('utf-8');
        });

        response.on('end', () => {
          const endTime = Date.now();
          resolve({
            success: true,
            status: response.statusCode || 0,
            statusText: response.statusMessage || '',
            headers: responseHeaders,
            body: responseData,
            size: Buffer.byteLength(responseData, 'utf-8'),
            time: endTime - startTime,
            error: undefined,
          });
        });
      });

      request.on('error', (error: Error) => {
        resolve({
          success: false,
          status: 0,
          statusText: 'Error',
          headers: {},
          body: '',
          size: 0,
          time: Date.now() - startTime,
          error: error.message || 'Request failed',
        });
      });

      (request as any).on('timeout', () => {
        request.abort();
        resolve({
          success: false,
          status: 0,
          statusText: 'Timeout',
          headers: {},
          body: '',
          size: 0,
          time: Date.now() - startTime,
          error: 'Request timeout',
        });
      });

      if (body && method !== 'GET' && method !== 'HEAD') {
        request.write(body);
      }

      request.end();
    } catch (error: any) {
      resolve({
        success: false,
        status: 0,
        statusText: 'Error',
        headers: {},
        body: '',
        size: 0,
        time: Date.now() - startTime,
        error: error?.message || 'Unknown error',
      });
    }
  });
}
