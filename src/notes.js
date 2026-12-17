const HEADING = /^(#{1,6})\s+(.+?)\s*#*$/;
const FENCE = /^\s*(`{3,}|~{3,})/;
const WIKI_LINK = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g;
const FILE_LINK = /\]\(([^)\s#]+\.(?:md|txt))(?:#[^)]*)?\)/gi;

export function noteName(path) {
  return path.split("/").pop().replace(/\.(?:md|txt)$/i, "").toLowerCase();
}

function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function findLinks(text) {
  return [...text.matchAll(WIKI_LINK), ...text.matchAll(FILE_LINK)]
    .map(match => noteName(decode(match[1].trim())));
}

export function splitNote(path, text) {
  const sections = [];
  let trail = [];
  let lines = [];
  let fence = null;

  const finish = () => {
    const body = lines.join("\n").trim();
    if (body) {
      sections.push({
        file: path,
        headings: trail.map(heading => heading.title),
        text: body,
        links: findLinks(body),
      });
    }
    lines = [];
  };

  for (const line of text.split(/\r?\n/)) {
    const mark = line.match(FENCE)?.[1];
    if (mark && (!fence || (mark[0] === fence[0] && mark.length >= fence.length))) {
      fence = fence ? null : mark;
    }
    const heading = fence || mark ? null : line.match(HEADING);
    if (!heading) {
      lines.push(line);
      continue;
    }
    finish();
    const level = heading[1].length;
    trail = [...trail.filter(item => item.level < level), { level, title: heading[2] }];
  }
  finish();
  return sections;
}
