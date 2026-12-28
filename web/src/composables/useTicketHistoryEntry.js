import { computed, toValue } from 'vue';
import { useFormat } from '@/composables/useFormat.js';

// The name of each recorded field on an entry's lines.
const LABELS = {
  code: 'Code',
  column: 'Status',
  title: 'Title',
  type: 'Type',
  priority: 'Priority',
  assignee: 'Assignee',
  reporter: 'Reporter',
  labels: 'Labels',
  points: 'Points',
  due: 'Due date',
  parent: 'Epic',
  sprint: 'Sprint',
  blocks: 'Blocks',
  relates: 'Relates to',
  duplicates: 'Duplicates',
  body: 'Description',
};

const VIA = { web: 'Board', cli: 'CLI', mcp: 'MCP' };

const LINKS = ['blocks', 'relates', 'duplicates'];

// What an edit of one field did.
const edited = (field) => {
  if (field === 'body') return 'edited the description';
  if (LINKS.includes(field)) return 'changed the links';
  return `changed the ${(LABELS[field] ?? field).toLowerCase()}`;
};

// What an entry did. A change with no author and no way in was made to the file itself.
const what = (/** @type {import('@/api/tickets.js').HistoryEntry} */ entry) => {
  const { action, by, via, changes } = entry;
  if (action === 'create') return 'created the ticket';
  if (!by && !via) return 'edited the file by hand';
  if (action === 'move') return 'moved the ticket';
  if (action === 'document') return 'added a document';
  if (action === 'renumber') return 'gave the ticket a new code';
  return changes.length === 1 ? edited(changes[0].field) : `changed ${changes.length} fields`;
};

/**
 * One changed field as an entry shows it.
 *
 * @typedef {object} HistoryLine
 * @property {string} field - The changed field.
 * @property {string} label - The field's name.
 * @property {string | number | string[]} [from] - The value before.
 * @property {string | number | string[]} [to] - The value after.
 * @property {string} [text] - The words that stand for both values.
 */

/**
 * Provides the words of one history entry.
 *
 * @param {import('vue').MaybeRefOrGetter<import('@/api/tickets.js').HistoryEntry>} entry - The entry.
 * @returns {{
 *   name: import('vue').ComputedRef<string>,
 *   action: import('vue').ComputedRef<string>,
 *   via: import('vue').ComputedRef<string>,
 *   lines: import('vue').ComputedRef<HistoryLine[]>,
 * }} Who made the change, what it did, where it was made (empty when not known), and a line for each changed field: its
 *   name with its old and new value, or with the text that stands for both.
 */
export const useTicketHistoryEntry = (entry) => {
  const { cap } = useFormat();

  const name = computed(() => toValue(entry).by || 'Unknown author');
  const action = computed(() => what(toValue(entry)));
  const via = computed(() => VIA[toValue(entry).via] ?? toValue(entry).via ?? '');
  const lines = computed(() => {
    const { changes, document } = toValue(entry);
    const rows = changes.map(({ field, from, to, sections }) => {
      const label = LABELS[field] ?? field;
      if (!sections) return { field, label, from, to };
      return { field, label, text: sections.map((s) => s || 'Text before the first heading').join(', ') };
    });
    return document ? [{ field: 'document', label: 'Document', text: cap(document) }, ...rows] : rows;
  });

  return { name, action, via, lines };
};
