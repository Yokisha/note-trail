import assert from "node:assert/strict";
import { test } from "node:test";

import { ask, buildGraph, walk } from "../src/graph.js";
import { splitNote } from "../src/notes.js";
import { root, words } from "../src/text.js";

const graphOf = notes => buildGraph(
  Object.entries(notes).flatMap(([name, text]) => splitNote(name, text)));

test("sections keep their heading trail", () => {
  const sections = splitNote("a.md", "# One\nfirst\n## Two\nsecond\n# Three\nthird");
  assert.deepEqual(sections.map(s => s.headings), [["One"], ["One", "Two"], ["Three"]]);
});

test("a hash inside a code block is not a heading", () => {
  const sections = splitNote("a.md", "# Setup\n```\n# a comment\n```\nafter");
  assert.equal(sections.length, 1);
  assert.match(sections[0].text, /# a comment/);
});

test("both link styles are found", () => {
  const [section] = splitNote("a.md", "See [[Other Note|this]] and [that](docs/My%20File.md#part).");
  assert.deepEqual(section.links, ["other note", "my file"]);
});

test("a broken percent code does not stop loading", () => {
  assert.deepEqual(splitNote("a.md", "[x](100%.md)")[0].links, ["100%"]);
});

test("English endings are reduced and Nepali words stay whole", () => {
  assert.equal(root("studies"), root("study"));
  assert.equal(root("notes"), root("note"));
  assert.equal(root("making"), root("make"));
  assert.equal(root("classes"), root("class"));
  assert.deepEqual(words("नेपालको विद्यार्थी").map(w => w.shown), ["नेपालको", "विद्यार्थी"]);
});

test("the most relevant section comes first", () => {
  const graph = graphOf({
    "tea.md": "# Tea\nBoil water and add leaves.",
    "rice.md": "# Rice\nWash the grains before cooking.",
  });
  const { results } = ask(graph, "How do I wash rice grains?");
  assert.equal(results[0].section.file, "rice.md");
  assert.deepEqual(results[0].matched, ["wash", "rice", "grains"]);
});

test("a link reaches a note that shares no words", () => {
  const notes = link => ({
    "fever.md": `High temperature in children. ${link}`,
    "clinic.md": "Open Sunday until noon.",
    "garden.md": "Plant tomatoes after winter.",
  });
  const position = link => ask(graphOf(notes(link)), "temperature children").results
    .findIndex(result => result.section.file === "clinic.md");
  assert.equal(position("[[clinic]]"), 1);
  assert.equal(position(""), -1);
});

test("unknown questions are refused and name the missing words", () => {
  const graph = graphOf({ "tea.md": "Boil water and add leaves." });
  assert.deepEqual(ask(graph, "volcano eruption"), {
    results: [], related: [], missing: ["volcano", "eruption"],
  });
  assert.equal(ask(graph, "what is the").results.length, 0);
});

test("the walk keeps a total of one", () => {
  const visits = walk([[[1, 1]], [[0, 0.5], [2, 0.5]], []], [1, 0, 0]);
  assert.ok(Math.abs(visits.reduce((a, b) => a + b) - 1) < 1e-9);
});
