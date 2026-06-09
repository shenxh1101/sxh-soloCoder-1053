import * as Diff from 'diff';

export interface DiffResult {
  value: string;
  added?: boolean;
  removed?: boolean;
}

export function diffLines(oldText: string, newText: string): DiffResult[] {
  const changes = Diff.diffLines(oldText || '', newText || '', {
    ignoreWhitespace: false,
    newlineIsToken: true,
  });

  return changes.map((change) => ({
    value: change.value,
    added: change.added,
    removed: change.removed,
  }));
}

export function diffWords(oldText: string, newText: string): DiffResult[] {
  const changes = Diff.diffWords(oldText || '', newText || '', {
    ignoreWhitespace: false,
  });

  return changes.map((change) => ({
    value: change.value,
    added: change.added,
    removed: change.removed,
  }));
}

export function diffJson(oldJson: string, newJson: string): DiffResult[] {
  try {
    const oldObj = JSON.parse(oldJson || '{}');
    const newObj = JSON.parse(newJson || '{}');

    const changes = Diff.diffJson(oldObj, newObj, {
      stringifyReplacer: (_key: string, value: unknown) => value,
    });

    return changes.map((change) => ({
      value: change.value,
      added: change.added,
      removed: change.removed,
    }));
  } catch {
    return diffLines(oldJson, newJson);
  }
}

export function renderDiffToHtml(changes: DiffResult[]): string {
  return changes
    .map((change) => {
      const escapedValue = escapeHtml(change.value);

      if (change.added) {
        return `<span class="bg-green-500/30 text-green-400">${escapedValue}</span>`;
      }
      if (change.removed) {
        return `<span class="bg-red-500/30 text-red-400 line-through">${escapedValue}</span>`;
      }
      return `<span class="text-gray-300">${escapedValue}</span>`;
    })
    .join('');
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function getDiffStats(changes: DiffResult[]): {
  additions: number;
  deletions: number;
} {
  let additions = 0;
  let deletions = 0;

  changes.forEach((change) => {
    const lineCount = (change.value.match(/\n/g) || []).length;
    if (change.added) {
      additions += lineCount || 1;
    } else if (change.removed) {
      deletions += lineCount || 1;
    }
  });

  return { additions, deletions };
}
