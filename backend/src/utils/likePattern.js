// Turns user-typed search text into a LIKE pattern: "%text%".
// % and _ typed by the user become plain characters. Returns null when there is nothing to search for.
export const toLikePattern = (search) => {
  const text = typeof search === 'string' ? search.trim() : '';
  if (!text) return null;

  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
};