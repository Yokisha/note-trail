import { noteName } from "./notes.js";
import { words } from "./text.js";

const HEADING_WEIGHT = 2;
const NEIGHBOUR_SHARE = 0.2;
const LINK_SHARE = 0.4;
const MIN_SHARE_OF_BEST = 0.15;

function countWords(section) {
  const counts = new Map();
  const add = (text, weight) => {
    for (const { key } of words(text)) counts.set(key, (counts.get(key) ?? 0) + weight);
  };
  add(section.text, 1);
  add([noteName(section.file), ...section.headings].join(" "), HEADING_WEIGHT);
  return counts;
}

export function buildGraph(sections) {
  const counts = sections.map(countWords);
  const terms = new Map();
  const shown = new Map();
  counts.forEach((sectionCounts, index) => {
    for (const key of sectionCounts.keys()) {
      if (!terms.has(key)) terms.set(key, []);
      terms.get(key).push(index);
    }
  });
  for (const section of sections) {
    for (const word of words([section.text, ...section.headings].join(" "))) {
      if (!shown.has(word.key)) shown.set(word.key, word.shown);
    }
  }

  const rarity = key => Math.log(1 + sections.length / terms.get(key).length);
  const keys = [...terms.keys()];
  const nodeOf = new Map(keys.map((key, index) => [key, sections.length + index]));
  const edges = Array.from({ length: sections.length + keys.length }, () => []);

  counts.forEach((sectionCounts, index) => {
    for (const [key, count] of sectionCounts) {
      const weight = (1 + Math.log(count)) * rarity(key);
      edges[index].push([nodeOf.get(key), weight]);
      edges[nodeOf.get(key)].push([index, weight / Math.sqrt(sectionCounts.size)]);
    }
  });

  const byName = new Map();
  sections.forEach((section, index) => {
    const name = noteName(section.file);
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(index);
  });
  sections.forEach((section, index) => {
    const total = edges[index].reduce((sum, [, weight]) => sum + weight, 0) || 1;
    const spread = (targets, share) => {
      for (const target of targets) edges[index].push([target, total * share / targets.length]);
    };
    spread([index - 1, index + 1].filter(i => sections[i]?.file === section.file), NEIGHBOUR_SHARE);
    const linked = [...new Set(section.links)].flatMap(name => byName.get(name) ?? []);
    spread(linked.filter(i => i !== index), LINK_SHARE);
  });

  const moves = edges.map(list => {
    const total = list.reduce((sum, [, weight]) => sum + weight, 0);
    return list.map(([target, weight]) => [target, weight / total]);
  });
  return { sections, counts, keys, nodeOf, shown, moves, rarity };
}

export function walk(moves, start, restart = 0.35, steps = 40) {
  let current = start;
  for (let step = 0; step < steps; step += 1) {
    const next = start.map(value => value * restart);
    current.forEach((amount, node) => {
      if (!amount) return;
      if (!moves[node].length) {
        start.forEach((value, index) => { next[index] += (1 - restart) * amount * value; });
      }
      for (const [target, share] of moves[node]) next[target] += (1 - restart) * amount * share;
    });
    current = next;
  }
  return current;
}

export function ask(graph, question, limit = 4) {
  const asked = [...new Map(words(question).map(word => [word.key, word.shown]))];
  const known = asked.filter(([key]) => graph.nodeOf.has(key));
  const missing = asked.filter(([key]) => !graph.nodeOf.has(key)).map(([, shown]) => shown);
  if (!known.length || missing.length > known.length) return { results: [], related: [], missing };

  const start = new Array(graph.moves.length).fill(0);
  const total = known.reduce((sum, [key]) => sum + graph.rarity(key), 0);
  for (const [key] of known) start[graph.nodeOf.get(key)] = graph.rarity(key) / total;
  const visits = walk(graph.moves, start);

  const ranked = graph.sections
    .map((section, index) => ({
      section,
      score: visits[index],
      matched: known.filter(([key]) => graph.counts[index].has(key)).map(([, shown]) => shown),
    }))
    .sort((first, second) => second.score - first.score);
  const best = ranked[0].score;
  const askedKeys = new Set(asked.map(([key]) => key));
  return {
    results: ranked.slice(0, limit).filter(result => result.score >= best * MIN_SHARE_OF_BEST),
    related: graph.keys
      .filter(key => !askedKeys.has(key) && graph.shown.has(key) && !/^\p{N}+$/u.test(key))
      .map(key => [graph.shown.get(key), visits[graph.nodeOf.get(key)] * graph.rarity(key)])
      .sort((first, second) => second[1] - first[1])
      .slice(0, 6)
      .map(([shown]) => shown),
    missing,
  };
}
