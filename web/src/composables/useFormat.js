// Date text for the ticket view. A date without a time (a due date) is a calendar day and is read
// as UTC so it never slips a day; a full timestamp is shown in the viewer's own zone.

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const formatDay = (iso) => {
  return new Date(iso + (DAY_ONLY.test(iso) ? 'T00:00:00Z' : '')).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: DAY_ONLY.test(iso) ? 'UTC' : undefined,
  });
};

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

// Small text formatters shared by the views.
export const useFormat = () => {
  const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  return { formatDay, formatDate, relativeTime, cap, count };
};
