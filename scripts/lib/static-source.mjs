// Offset-preserving lexical filtering, not a language parser. Never evaluates source.
// Comment masking retains quoted literals for narrow literal-pattern matching;
// code masking excludes strings too, so a match must begin in code.
export function sourceMasks(source, language = "js") {
  const comments = source.split(""), code = source.split("");
  function blank(from, to, target) {
    for (let i = from; i < to; i++) if (source[i] !== "\n" && source[i] !== "\r") target[i] = " ";
  }
  let i = 0;
  while (i < source.length) {
    const from = i;
    const lineComment = language === "python" ? source[i] === "#" :
      language === "sql" ? source.startsWith("--", i) : source.startsWith("//", i);
    if (lineComment) {
      while (i < source.length && source[i] !== "\n") i++;
      blank(from, i, comments); blank(from, i, code); continue;
    }
    if (language !== "python" && source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      i = end === -1 ? source.length : end + 2;
      blank(from, i, comments); blank(from, i, code); continue;
    }
    if (source[i] === "'" || source[i] === '"' || (language === "js" && source[i] === "`")) {
      const quote = language === "python" && source.startsWith(source[i].repeat(3), i) ? source[i].repeat(3) : source[i];
      i += quote.length;
      while (i < source.length) {
        if (source[i] === "\\") { i += 2; continue; }
        if (source.startsWith(quote, i)) {
          i += quote.length;
          if (language === "sql" && source.startsWith(quote, i)) { i += quote.length; continue; }
          break;
        }
        i++;
      }
      blank(from, Math.min(i, source.length), code); continue;
    }
    // Conservatively mask common JS regex literals after expression delimiters.
    if (language === "js" && source[i] === "/" && /(?:^|[=(:,;!&|?{}\[\n])\s*$/.test(code.slice(Math.max(0, i - 120), i).join(""))) {
      let j = i + 1, inClass = false;
      for (; j < source.length && source[j] !== "\n"; j++) {
        if (source[j] === "\\") { j++; continue; }
        if (source[j] === "[") inClass = true;
        if (source[j] === "]") inClass = false;
        if (source[j] === "/" && !inClass) break;
      }
      if (source[j] === "/") { i = j + 1; blank(from, i, code); continue; }
    }
    i++;
  }
  return { comments: comments.join(""), code: code.join("") };
}

const method = "(get|post|put|patch|delete|options|head|all)";
const jsReceiver = "(app|router|server|api|fastify|hono)";
const literalPath = /^(["'`])([^\r\n"'\x60]+)\1\s*(?=[,)])/;
export function staticHandlerRegistrations(relative, source) {
  const python = /\.py$/i.test(relative);
  const { comments, code } = sourceMasks(source, python ? "python" : "js");
  const records = [];
  // FastAPI-style decorators are only supported with a direct FastAPI import.
  const supported = !python || /^\s*(?:from\s+fastapi(?:\.[\w.]+)?\s+import\s+|import\s+fastapi\b)/m.test(code);
  if (!supported) return { records, supported };
  const pattern = python
    ? new RegExp("@([A-Za-z_][\\w]*)\\." + method + "\\s*\\(\\s*", "g")
    : new RegExp("\\b" + jsReceiver + "\\." + method + "\\s*\\(\\s*", "g");
  for (const match of comments.matchAll(pattern)) {
    if (code[match.index] !== match[0][0] || (!python && code[match.index - 1] === ".")) continue;
    const argument = literalPath.exec(comments.slice(match.index + match[0].length, match.index + match[0].length + 1024));
    const path = argument?.[2];
    const route = path?.startsWith("/") && !/\$\{|\\/.test(path) ? path : null;
    // Literal non-paths (e.g. app.get('setting')) are not route registrations.
    if (path && !path.startsWith("/")) continue;
    records.push({ method: match[2].toUpperCase(), route, offset: match.index,
      kind: python ? "fastapi-decorator" : match[1] === "fastify" ? "fastify-route-registration" :
      match[1] === "hono" ? "hono-route-registration" : "express-style-route-registration" });
  }
  return { records, supported };
}

export function isJsSource(relative) {
  return /\.(?:[cm]?[jt]s|[jt]sx)$/i.test(relative);
}

export function inCodeMatches(source, pattern, language = "js") {
  const { comments, code } = sourceMasks(source, language);
  return [...comments.matchAll(pattern)].filter(match => code[match.index] === match[0][0] && match[0][0] !== " ");
}
