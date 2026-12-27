import { entryUrl, metaLine, when } from "./entries";
import type { DetailEntry, Entries, Entry } from "./entries";
import { connect, features, profile, writing } from "./site";

/** Markdown twins of the HTML pages, for agents: /llms.txt, /index.md, and /<category>/<slug>/index.md. */

const absolute = (path: string) => new URL(path, import.meta.env.SITE).href;

const heading = (entry: Entry) => (entry.collection === "work" ? `${entry.data.role} at ${entry.data.title}` : entry.data.title);

const markdownUrl = (entry: Entry) =>
  entry.collection === "speaking" ? entry.data.url : absolute(`${entryUrl(entry)}index.md`);

const entryLine = (entry: Entry) =>
  `- [${heading(entry)}](${markdownUrl(entry)}): ${entry.data.summary} (${when(entry)})`;

/** The intro with its work entries resolved, as from `introParagraphs()`. */
export type Intro = ReadonlyArray<ReadonlyArray<string | Entry>>;

const introMarkdown = (intro: Intro) =>
  intro
    .map((paragraph) =>
      paragraph
        .map((part) => (typeof part === "string" ? part : `[${part.data.title}](${markdownUrl(part)})`))
        .join(""),
    )
    .join("\n\n");

/** A Markdown document: blocks separated by a blank line, empty ones dropped, one final newline. */
const markdownDocument = (blocks: ReadonlyArray<string>) => `${blocks.filter((block) => block !== "").join("\n\n")}\n`;

const sections = ({ work, projects, speaking }: Entries) =>
  [
    "## Experience",
    work.map(entryLine).join("\n"),
    "## Side projects",
    projects.map(entryLine).join("\n"),
    "## Writing and talks",
    [...writing.map((post) => `- [${post.title}](${post.href}) (${post.year})`), ...speaking.map(entryLine)].join("\n"),
    "## Features",
    features.map(({ title, href }) => `- [${title}](${href})`).join("\n"),
    "## Connect",
    connect.map(({ label, href }) => `- ${label}: ${href.startsWith("/") ? absolute(href) : href.replace(/^mailto:/, "")}`).join("\n"),
  ].join("\n\n");

/** llms.txt: H1, blockquote summary, then link lists (https://llmstxt.org/). */
export const llmsTxt = (entries: Entries) =>
  markdownDocument([
    `# ${profile.name}`,
    `> ${profile.description}. Every page has a Markdown twin at <page URL>/index.md, and HTML pages answer \`Accept: text/markdown\`.`,
    `- [Home](${absolute("/index.md")}): intro, experience, side projects, writing, features, and contact`,
    sections(entries),
  ]);

export const homeMarkdown = (entries: Entries, intro: Intro) =>
  markdownDocument([`# ${profile.name}`, introMarkdown(intro), sections(entries)]);

export const entryMarkdown = (entry: DetailEntry) =>
  markdownDocument([
    `# ${entry.data.title}`,
    metaLine(entry),
    entry.data.summary,
    entry.data.links.map((link) => `- [${link.label}](${link.url})`).join("\n"),
    (entry.body ?? "").trim(),
    `[← ${profile.name}](${absolute("/index.md")})`,
  ]);
