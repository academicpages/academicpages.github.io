/**
 * YAML frontmatter parser and serializer for Jekyll Markdown/HTML documents.
 * Uses global `window.jsyaml` loaded from CDN in admin/index.html.
 */

const FM_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/**
 * Split a Jekyll document into `{ frontmatter, body, hasFrontmatter }`.
 */
export function parseDocument(rawText) {
  const match = rawText.match(FM_REGEX);
  if (!match) {
    return { frontmatter: {}, body: rawText, hasFrontmatter: false };
  }

  const yamlText = match[1];
  const body = match[2] ?? "";
  let parsed = {};
  try {
    parsed = window.jsyaml.load(yamlText) || {};
    if (typeof parsed !== "object" || Array.isArray(parsed)) {
      parsed = {};
    }
  } catch (err) {
    throw new Error(`Invalid YAML frontmatter: ${err.message}`);
  }

  // Normalize Date objects produced by js-yaml into YYYY-MM-DD strings
  const normalized = {};
  for (const [key, val] of Object.entries(parsed)) {
    if (val instanceof Date) {
      normalized[key] = val.toISOString().slice(0, 10);
    } else {
      normalized[key] = val;
    }
  }

  return { frontmatter: normalized, body, hasFrontmatter: true };
}

/**
 * Serialize `{ frontmatter, body }` back into a Jekyll document string.
 */
export function serializeDocument(frontmatter, body) {
  // Remove undefined/null/empty-string optional fields only if they were never set,
  // but keep booleans (false) and arrays.
  const cleaned = {};
  for (const [key, val] of Object.entries(frontmatter)) {
    if (val === undefined || val === "") continue;
    cleaned[key] = val;
  }

  const yamlStr = window.jsyaml
    .dump(cleaned, {
      lineWidth: -1,
      noRefs: true,
      quotingType: '"',
    })
    .trimEnd();

  const cleanBody = body.replace(/^\r?\n+/, "");
  return `---\n${yamlStr}\n---\n\n${cleanBody}`;
}
