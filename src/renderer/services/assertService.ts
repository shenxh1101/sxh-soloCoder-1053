import type { Assertion, ResponseData } from '../../types';

function getJsonValue(body: string, path: string): string {
  try {
    const data = JSON.parse(body);
    const parts = path.replace(/^\$/, '').split('.').filter(Boolean);
    let current: unknown = data;

    for (const part of parts) {
      const arrayMatch = part.match(/^(\w+)\[(\d+)\]$/);
      if (arrayMatch) {
        const [, key, index] = arrayMatch;
        if (current && typeof current === 'object' && key in current) {
          current = (current as Record<string, unknown>)[key];
          if (Array.isArray(current)) {
            current = current[parseInt(index, 10)];
          }
        } else {
          return '';
        }
      } else if (current && typeof current === 'object' && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return '';
      }
    }

    return current !== undefined && current !== null ? String(current) : '';
  } catch {
    return '';
  }
}

function compareValues(
  actual: string | number,
  expected: string,
  operator: Assertion['operator']
): boolean {
  const actualStr = String(actual);
  const actualNum = Number(actual);
  const expectedNum = Number(expected);

  switch (operator) {
    case 'equals':
      return actualStr === expected;
    case 'not_equals':
      return actualStr !== expected;
    case 'contains':
      return actualStr.includes(expected);
    case 'not_contains':
      return !actualStr.includes(expected);
    case 'greater_than':
      return !isNaN(actualNum) && !isNaN(expectedNum) && actualNum > expectedNum;
    case 'less_than':
      return !isNaN(actualNum) && !isNaN(expectedNum) && actualNum < expectedNum;
    default:
      return false;
  }
}

export function runAssertions(
  assertions: Assertion[],
  response: ResponseData
): Assertion[] {
  return assertions.map((assertion) => {
    let actualValue = '';
    let passed = false;

    switch (assertion.type) {
      case 'status_code':
        actualValue = String(response.status);
        passed = compareValues(response.status, assertion.expectedValue, assertion.operator);
        break;

      case 'body_contains':
        actualValue = response.body.substring(0, 100) + (response.body.length > 100 ? '...' : '');
        passed = compareValues(response.body, assertion.expectedValue, assertion.operator);
        break;

      case 'json_path':
        actualValue = getJsonValue(response.body, assertion.jsonPath || '');
        passed = compareValues(actualValue, assertion.expectedValue, assertion.operator);
        break;

      case 'header_exists':
        actualValue = Object.keys(response.headers)
          .map((k) => k.toLowerCase())
          .includes(assertion.expectedValue.toLowerCase())
          ? '存在'
          : '不存在';
        passed = actualValue === '存在';
        break;

      case 'response_time':
        actualValue = String(response.time);
        passed = compareValues(response.time, assertion.expectedValue, assertion.operator);
        break;
    }

    return {
      ...assertion,
      actualValue,
      passed,
    };
  });
}
