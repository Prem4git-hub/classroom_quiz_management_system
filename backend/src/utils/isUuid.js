const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// True only for a string shaped like a UUID. Used before any database lookup by id.
export const isUuid = (value) => typeof value === 'string' && UUID_PATTERN.test(value);