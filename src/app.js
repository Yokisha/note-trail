import { ask, buildGraph } from "./graph.js";
import { splitNote } from "./notes.js";

const SAMPLES = ["how-it-works.md", "writing-notes.md", "privacy.md"];
const find = selector => document.querySelector(selector);
let graph = null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function useNotes(files) {
  const sections = files.flatMap(({ name, text }) => splitNote(name, text));
  graph = sections.length ? buildGraph(sections) : null;
  find("#status").textContent = graph
    ? `${files.length} notes, ${sections.length} sections`
    : "No readable text in these notes.";
  find("#answers").replaceChildren();
}

function resultCard({ section, matched }) {
  const card = element("article");
  card.append(element("p", [section.file, ...section.headings].join(" › "), "trail"));
  card.append(element("div", section.text, "body"));
  card.append(element("p", matched.length
    ? `Contains: ${matched.join(", ")}`
    : "Reached through related words or links, not a direct match", "reason"));
  return card;
}

function relatedWords(related) {
  const group = element("p", "Related in your notes: ", "related");
  for (const word of related) {
    const button = element("button", word);
    button.type = "button";
    button.addEventListener("click", () => {
      find("#question").value = word;
      answer();
    });
    group.append(button);
  }
  return group;
}

function answer() {
  const question = find("#question").value.trim();
  if (!graph || !question) return;
  const { results, related, missing } = ask(graph, question);
  const parts = [];
  if (!results.length) parts.push(element("p", "Not found in your notes."));
  if (missing.length) parts.push(element("p", `Not in your notes: ${missing.join(", ")}`, "reason"));
  parts.push(...results.map(resultCard));
  if (related.length) parts.push(relatedWords(related));
  find("#answers").replaceChildren(...parts);
}

find("form").addEventListener("submit", event => {
  event.preventDefault();
  answer();
});

find("#files").addEventListener("change", async event => {
  const chosen = [...event.target.files].filter(file => /\.(?:md|txt)$/i.test(file.name));
  useNotes(await Promise.all(chosen.map(async file => ({ name: file.name, text: await file.text() }))));
});

async function loadSamples() {
  try {
    useNotes(await Promise.all(SAMPLES.map(async name => {
      const response = await fetch(`notes/${name}`);
      if (!response.ok) throw new Error(name);
      return { name, text: await response.text() };
    })));
  } catch {
    find("#status").textContent = "Sample notes could not be loaded. Choose your own notes.";
  }
  const question = new URLSearchParams(location.search).get("q");
  if (question) {
    find("#question").value = question;
    answer();
  }
}

loadSamples();
