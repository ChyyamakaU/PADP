const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

function sanitizeAndEscapeCell(value) {
  if (value === null || value === undefined) {
    return '';
  }

  let str = String(value);

  // Neutralize spreadsheet formula injection (OWASP CSV injection defense)
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }

  // RFC 4180 escaping
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Converts headers and rows into an RFC 4180 CSV string with formula-injection protection.
 * Supports `headers` as string[] (with rows as arrays or keyed objects) or `{ key, label }[]`.
 */
export function toCsv(headers, rows) {
  const normalizedHeaders = headers.map((h) =>
    typeof h === 'string' ? { key: h, label: h } : h,
  );

  const headerLine = normalizedHeaders
    .map((h) => sanitizeAndEscapeCell(h.label))
    .join(',');

  const dataLines = rows.map((row) => {
    if (Array.isArray(row)) {
      return row.map((cell) => sanitizeAndEscapeCell(cell)).join(',');
    }
    return normalizedHeaders
      .map((h) => sanitizeAndEscapeCell(row[h.key]))
      .join(',');
  });

  return [headerLine, ...dataLines].join('\r\n');
}
