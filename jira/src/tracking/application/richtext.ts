import { usageError } from '../../shared/errors.js';
import { asText } from '../../shared/text.js';
import { findNodes, isAdfDoc, type AdfDoc } from '../domain/richtext/adf.js';
import { markdownToAdf, UNRESOLVED_MENTION_ID } from '../domain/richtext/markdownToAdf.js';
import { resolvePerson } from './people.js';
import type { JiraGateway } from './ports.js';

export interface RichTextInput {
  markdown?: string;
  rawAdf?: string;
}

/** Turns CLI rich-text input into ADF with mentions resolved to account ids. */
export const toAdf = async (jira: JiraGateway, input: RichTextInput): Promise<AdfDoc> => {
  if (input.rawAdf !== undefined) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(input.rawAdf);
    } catch {
      throw usageError('--raw-adf is not valid JSON');
    }
    if (!isAdfDoc(parsed)) throw usageError('--raw-adf must be an ADF document: {"type":"doc","version":1,"content":[...]}');
    return parsed;
  }
  const doc = markdownToAdf(input.markdown ?? '');
  const mentions = findNodes(doc, (n) => n.type === 'mention' && n.attrs?.['id'] === UNRESOLVED_MENTION_ID);
  for (const m of mentions) {
    const name = asText(m.attrs?.['text']).replace(/^@/, '');
    const person = await resolvePerson(jira, name);
    m.attrs = { id: person.accountId, text: `@${person.displayName}` };
  }
  return doc;
};
