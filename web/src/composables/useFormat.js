const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const LIST_FORMAT = new Intl.ListFormat('en', { type: 'conjunction' });

const formatDay = (iso) => {
  return new Date(iso + (DAY_ONLY.test(iso) ? 'T00:00:00Z' : '')).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: DAY_ONLY.test(iso) ? 'UTC' : undefined,
  });
};

// A calendar day without its year, such as "Dec 24".
const formatShortDay = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const formatDate = (iso) => {
  if (DAY_ONLY.test(iso)) return formatDay(iso);
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const relativeTime = (iso, now = Date.now()) => {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  const unit = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} ago`;
  if (Number.isNaN(s) || s < 60) return 'just now';
  if (s < 3600) return unit(Math.floor(s / 60), 'minute');
  if (s < 86400) return unit(Math.floor(s / 3600), 'hour');
  if (s < 86400 * 60) return unit(Math.floor(s / 86400), 'day');
  return unit(Math.floor(s / (86400 * 30)), 'month');
};

// Upper-cases the first letter.
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// The items as one phrase after their noun, "label web" or "labels web, cli, and docs"; empty for no items.
const listed = (items, noun) => {
  if (!items?.length) return '';
  const names = LIST_FORMAT.format(items);
  return `${noun}${items.length === 1 ? '' : 's'} ${names}`;
};

/**
 * Provides the small text formatters shared by the views. A date without a time (a due date) is a calendar day and is
 * read as UTC so it never slips a day; a full timestamp is shown in the viewer's own zone.
 *
 * @returns {{
 *   formatDay: (iso: string) => string,
 *   formatShortDay: (iso: string) => string,
 *   formatDate: (iso: string) => string,
 *   relativeTime: (iso: string, now?: number) => string,
 *   cap: (s: string) => string,
 *   count: (n: number, noun: string) => string,
 *   listed: (items: string[] | undefined, noun: string) => string,
 * }} The function that formats a date as a calendar day, the function that formats a calendar day without its year, the
 *   function that formats a date (with the time when it has
 *   one), the function that says how long ago a timestamp was ("just now", "3 hours ago", with `now` in milliseconds,
 *   the current time when omitted), the function that upper-cases the first letter, the function that gives a
 *   count with its noun, plural unless the count is 1, the function that gives items as one phrase after their
 *   noun ("label web", "labels web and cli"), empty when there are none.
 */
export const useFormat = () => {
  const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  return { formatDay, formatShortDay, formatDate, relativeTime, cap, count, listed };
};
