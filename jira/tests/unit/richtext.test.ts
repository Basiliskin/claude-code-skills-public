import { describe, expect, it } from 'vitest';
import { adfToMarkdown } from '../../src/tracking/domain/richtext/adfToMarkdown.js';
import { markdownToAdf } from '../../src/tracking/domain/richtext/markdownToAdf.js';
import { toAdf } from '../../src/tracking/application/richtext.js';
import { FakeGateway } from './fakes.js';

const md = `# Title

Some **bold** and _italic_ with \`code\` and a [link](https://x.test).

- one
- two

1. first
2. second

\`\`\`ts
const a = 1;
\`\`\`

> quoted

| h1 | h2 |
| --- | --- |
| a | b |`;

describe('rich text', () => {
  it('round-trips the supported subset', () => {
    const doc = markdownToAdf(md);
    expect(doc.content.map((n) => n.type)).toEqual(['heading', 'paragraph', 'bulletList', 'orderedList', 'codeBlock', 'blockquote', 'table']);
    const back = adfToMarkdown(doc);
    expect(back.degraded).toEqual([]);
    expect(back.markdown).toBe(md);
  });

  it('degrades unknown nodes to text and reports them', () => {
    const r = adfToMarkdown({ type: 'doc', content: [{ type: 'panel', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hi' }] }] }] });
    expect(r.markdown).toBe('hi');
    expect(r.degraded).toEqual(['panel']);
  });

  it('resolves @[Name] mentions to account ids', async () => {
    const doc = await toAdf(new FakeGateway() as never, { markdown: 'ping @[Bob Jones]' });
    const mention = doc.content[0]?.content?.find((n) => n.type === 'mention');
    expect(mention?.attrs).toEqual({ id: 'b1', text: '@Bob Jones' });
  });

  it('rejects invalid raw ADF', async () => {
    await expect(toAdf(new FakeGateway() as never, { rawAdf: '{"type":"nope"}' })).rejects.toMatchObject({ code: 'USAGE' });
  });
});
