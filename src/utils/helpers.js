export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function pickDefined(source, keys) {
  return keys.reduce((result, key) => {
    if (source[key] !== undefined) result[key] = source[key];
    return result;
  }, {});
}
