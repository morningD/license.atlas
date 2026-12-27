// SPDX-License-Identifier: MulanPSL-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import { omitQuotedMailHistory } from '../../src/lib/tracker-mail-quotes.ts';

const quotedHistory = Array.from({ length: 12 }, (_, i) =>
  `${i % 2 === 0 ? '>' : '>>'} Older message line ${i + 1}.`,
).join('\n');

test('omits a long reply chain while retaining both top and bottom replies', () => {
  const message = `Current reply.\n\nOn May 2 Alex wrote:\n${quotedHistory}\nMy follow-up on the last question.`;
  assert.equal(omitQuotedMailHistory(message), 'Current reply.\n\nMy follow-up on the last question.');
});

test('preserves short quoted excerpts and the inline reply that follows', () => {
  const message = '> Is source distribution permitted?\nYes, under the same terms.';
  assert.equal(omitQuotedMailHistory(message), message);
});

test('keeps a long inline excerpt when it has no reply-history markers', () => {
  const excerpt = Array.from({ length: 12 }, (_, i) => `> License clause ${i + 1}.`).join('\n');
  const message = `Consider this clause.\n${excerpt}\nHere is why I would change it.`;
  assert.equal(omitQuotedMailHistory(message), message);
});

test('omits an unprefixed original message only when a reply header follows the separator', () => {
  const original = 'Current reply.\n\n-------------------\n\nDa: Alex\nInviato: Martedì\nOggetto: First mail\n\nPrevious full message.';
  assert.equal(omitQuotedMailHistory(original), 'Current reply.');
  const body = 'One paragraph.\n-----\nFrom: an example in the license text\nAnother paragraph.';
  assert.equal(omitQuotedMailHistory(body), body);
});

test('leaves the full-text view empty for a message that only repeats a long quote', () => {
  assert.equal(omitQuotedMailHistory(`On May 2 Alex wrote:\n${quotedHistory}`), '');
});
