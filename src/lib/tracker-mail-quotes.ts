// SPDX-License-Identifier: MulanPSL-2.0

export const QUOTE_PREFIX = /^[ \t]*((?:>[ \t]?)+)(.*)$/;

const REPLY_ATTRIBUTION = /^(?:on .+ (?:wrote|writes|said|sent)|am .+ schrieb.*|le .+ a écrit|il .+ ha scritto|el .+ escribió|(?:在|于).+写道)\s*[:：]?$/i;
const ORIGINAL_SEPARATOR = /^-{5,}(?:[ \t]+original message[ \t]+-{2,})?$/i;

function startsOriginalMessage(lines: string[], start: number): boolean {
  if (!ORIGINAL_SEPARATOR.test(lines[start].trim())) return false;

  const window = lines.slice(start + 1, start + 12);
  const from = window.findIndex(line => line.trim());
  if (from < 0 || from > 2 || !/^(?:from|da|de|von|发件人)\s*[:：]/i.test(window[from].trim())) return false;
  const headerLines = window.slice(from + 1);
  const blank = headerLines.findIndex(line => !line.trim());
  const headers = blank < 0 ? headerLines : headerLines.slice(0, blank);
  const subject = headers.some(line => /^(?:subject|oggetto|objet|betreff|主题)\s*[:：]/i.test(line.trim()));
  const sent = headers.some(line => /^(?:date|sent|inviato|envoyé|gesendet|发送时间|日期)\s*[:：]/i.test(line.trim()));
  return subject && sent;
}

export function omitQuotedMailHistory(body: string): string {
  const lines = body.split(/\r?\n/);
  const visible: string[] = [];

  for (let i = 0; i < lines.length;) {
    if (!QUOTE_PREFIX.test(lines[i])) {
      // A dated original-message header marks an older unprefixed tail.
      if (startsOriginalMessage(lines, i) && visible.some(line => line.trim() && !QUOTE_PREFIX.test(line))) break;
      visible.push(lines[i++]);
      continue;
    }

    const start = i;
    let quotedLines = 0;
    let quotedChars = 0;
    let nested = false;
    let end = i;
    while (i < lines.length) {
      const quote = lines[i].match(QUOTE_PREFIX);
      if (quote) {
        const content = quote[2].trim();
        nested ||= />[ \t]*>/.test(quote[1]);
        if (content) {
          quotedLines++;
          quotedChars += content.length;
        }
        end = i + 1;
      } else if (lines[i].trim()) {
        break;
      }
      i++;
    }
    i = end;

    // Keep excerpts beside inline replies unless there is evidence of an
    // older thread: an attribution, nested quoting, or a quoted-only tail.
    const previousText = visible.findLastIndex(line => line.trim());
    const attribution = REPLY_ATTRIBUTION.test(visible[previousText]?.trim() || "");
    const longQuote = quotedLines >= 10 || quotedChars >= 600;
    const trailingQuote = longQuote && !lines.slice(end).some(line => line.trim() && !QUOTE_PREFIX.test(line));
    if (!longQuote || (!attribution && !nested && !trailingQuote)) {
      visible.push(...lines.slice(start, end));
      continue;
    }
    visible.length = previousText + (attribution ? 0 : 1);
    while (visible.length > 0 && !visible.at(-1)?.trim()) visible.pop();
    if (visible.length > 0) visible.push("");
  }

  return visible.join("\n").trim();
}
