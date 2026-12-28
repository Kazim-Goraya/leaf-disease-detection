import { Fragment, type ReactNode } from "react";

/** Each word in its own element, so a word fades in once, when it first appears. */
function fadeWords(text: string): ReactNode[] {
  return text.split(/(\s+)/).map((word, i) => (word.trim() ? <span key={i} className="word-in">{word}</span> : word));
}

/** Renders **bold** inside a line of text. */
function inline(text: string, fade: boolean): ReactNode[] {
  const show = (s: string) => (fade ? fadeWords(s) : s);
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold">{show(part.slice(2, -2))}</strong>
    ) : (
      <Fragment key={i}>{show(part)}</Fragment>
    ),
  );
}

/** Tidies text that is still being written, so ** marks and lone list markers never flash up while a reply streams in. */
export function tidyPartial(text: string): string {
  const trimmed = text
    .replace(/(^|\n)[ \t]*([-*•]|\d+[.)]|#{1,6})[ \t]*$/, "$1") // a bullet, number or heading mark with no words yet
    .replace(/(^|[^*])\*$/, "$1"); // first half of a ** mark
  const line = trimmed.slice(trimmed.lastIndexOf("\n") + 1);
  if ((line.split("**").length - 1) % 2 === 0) return trimmed;
  return trimmed.endsWith("**") ? trimmed.slice(0, -2) : `${trimmed}**`;
}

/**
 * Minimal, safe markdown for chat replies: paragraphs, bullet and numbered lists,
 * headings (shown as bold lines) and bold text. No HTML is ever injected.
 * With `fade`, words fade in as they are added.
 */
export function SimpleMarkdown({ text, fade = false }: { text: string; fade?: boolean }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) blocks.push(<p key={blocks.length}>{inline(para.join(" "), fade)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(
      <Tag key={blocks.length} start={list.ordered && list.start !== 1 ? list.start : undefined} className={`${list.ordered ? "list-decimal" : "list-disc"} space-y-1 pl-5`}>
        {list.items.map((item, i) => <li key={i}>{inline(item, fade)}</li>)}
      </Tag>,
    );
    list = null;
  };

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,6}\s+(.*)$/);

    if (bullet || numbered) {
      flushPara();
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flushList();
        // Keep the reply's own numbering when a step list is split by bullets
        list = { ordered, start: numbered ? Number(numbered[1]) : 1, items: [] };
      }
      list.items.push(bullet ? bullet[1] : numbered![2]);
    } else if (heading) {
      flushPara();
      flushList();
      blocks.push(<p key={blocks.length} className="font-semibold">{inline(heading[1].replace(/\*\*/g, ""), fade)}</p>);
    } else if (!line) {
      flushPara();
      flushList();
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();

  return <div className="space-y-3">{blocks}</div>;
}
