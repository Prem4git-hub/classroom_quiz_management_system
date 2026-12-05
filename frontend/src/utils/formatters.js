// Formats an ISO date string as, for example, "5 Dec 2026". Returns a dash if it can't be read.
export const formatDate = (isoString) => {
  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};