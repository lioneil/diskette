const DAY = 86400000;

/**
 * Turns a YYYY-MM-DD string into a day number, from the UTC parts so a daylight saving change cannot shift a day.
 *
 * @param {string} iso - The calendar date.
 * @returns {number} Days since the epoch.
 */
const dayNumber = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / DAY;
};

/**
 * The local calendar date as YYYY-MM-DD.
 *
 * @param {Date} [date] - The moment to format, now by default.
 * @returns {string} The local date.
 */
const todayISO = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * The date a number of days after another.
 *
 * @param {string} iso - The calendar date.
 * @param {number} days - The days to add, negative for before.
 * @returns {string} The resulting date as YYYY-MM-DD.
 */
const addDays = (iso, days) => {
  return new Date((dayNumber(iso) + days) * DAY).toISOString().slice(0, 10);
};

/**
 * The days from one date to another.
 *
 * @param {string} from - The first calendar date.
 * @param {string} to - The second calendar date.
 * @returns {number} The days from the first to the second, negative when the second is earlier.
 */
const daysBetween = (from, to) => {
  return dayNumber(to) - dayNumber(from);
};

/**
 * Reads a YYYY-MM-DD string as a local calendar day, so the viewer's time zone cannot move it.
 *
 * @param {string} iso - The calendar date.
 * @returns {string} The month and day, such as "Oct 29".
 */
const shortDate = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

/**
 * Describes where today falls in a sprint: the days left or over, and how far through its length it is.
 *
 * @param {{ start?: string, end?: string }} sprint - The sprint's first and last day.
 * @param {string} today - Today's date as YYYY-MM-DD.
 * @returns {{ text: string, short: string, late: boolean, pace: number | null }} The long and short wording, whether the sprint is over, and the elapsed share from 0 to 1 (null without dates).
 */
const sprintDays = (sprint, today) => {
  if (!sprint.start || !sprint.end) return { text: '', short: '', late: false, pace: null };
  const start = dayNumber(sprint.start);
  const end = dayNumber(sprint.end);
  const now = dayNumber(today);
  const length = end - start + 1;
  const left = end - now;
  const gone = Math.min(Math.max(now - start, 0), length);
  if (left < 0) {
    const over = -left;
    const unit = over === 1 ? 'day' : 'days';
    return { text: `${over} ${unit} over`, short: `${over}d over`, late: true, pace: 1 };
  }
  const pace = gone / length;
  if (left === 0) return { text: 'Ends today', short: 'today', late: false, pace };
  return { text: `${left} ${left === 1 ? 'day' : 'days'} left`, short: `${left}d`, late: false, pace };
};

/**
 * The sprint day arithmetic.
 *
 * @returns {{
 *   sprintDays: (sprint: { start?: string, end?: string }, today: string) => { text: string, short: string, late: boolean, pace: number | null },
 *   todayISO: (date?: Date) => string,
 *   addDays: (iso: string, days: number) => string,
 *   daysBetween: (from: string, to: string) => number,
 *   shortDate: (iso: string) => string,
 * }} The day description, today's local date, a date moved by some days, the days between two dates, and a date as
 *   month and day.
 */
export const useSprintDays = () => {
  return { sprintDays, todayISO, addDays, daysBetween, shortDate };
};
