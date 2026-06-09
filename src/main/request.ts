import { net } from 'electron';
import type { SendRequestArgs, SendResponse } from '../shared/ipcTypes';

export async function sendHttpRequest(args: SendRequestArgs): Promise<SendResponse> {
  const { method, url, headers, body, timeout = 30000 } = args;

  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    let responseData = '';
    const responseHeaders: Record<string, string> = {};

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
          status: response.statusCode || 0,
          statusText: response.statusMessage || '',
          headers: responseHeaders,
          body: responseData,
          size: Buffer.byteLength(responseData, 'utf-8'),
          time: endTime - startTime,
        });
      });
    });

    request.on('error', (error: Error) => {
      reject(error);
    });

    (request as any).on('timeout', () => {
      request.abort();
      reject(new Error('Request timeout'));
    });

    if (body && method !== 'GET' && method !== 'HEAD') {
      request.write(body);
    }

    request.end();
  });
}
