// How a column looks: a known column gets its own dot; any other column is neutral.
const DOTS = {
  backlog: 'var(--secondary)',
  todo: 'var(--info)',
  'in-progress': 'var(--accent)',
  review: 'var(--warning)',
  done: 'var(--success)',
}

export const columnDot = (name) => DOTS[name] || 'var(--secondary)'

export function columnTitle(name) {
  const words = name.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}
