import type { Comment } from '../domain/issue.js';
import { performWrite, type TrackingDeps, type WriteResult } from './context.js';
import { assertKey } from './issues.js';
import { toAdf, type RichTextInput } from './richtext.js';

export const listComments = (deps: TrackingDeps, key: string): Promise<Comment[]> => deps.jira.listComments(assertKey(key));

export const addComment = async (deps: TrackingDeps, key: string, body: RichTextInput): Promise<WriteResult<Comment>> => {
  const k = assertKey(key);
  const adf = await toAdf(deps.jira, body);
  return performWrite(deps, { action: `comment add ${k}`, payload: { body: adf } }, () => deps.jira.addComment(k, adf));
};

export const editComment = async (deps: TrackingDeps, key: string, commentId: string, body: RichTextInput): Promise<WriteResult<Comment>> => {
  const k = assertKey(key);
  const adf = await toAdf(deps.jira, body);
  return performWrite(deps, { action: `comment edit ${k}/${commentId}`, payload: { body: adf } }, () => deps.jira.editComment(k, commentId, adf));
};

export const deleteComment = (deps: TrackingDeps, key: string, commentId: string): Promise<WriteResult<{ deleted: string }>> => {
  const k = assertKey(key);
  return performWrite(deps, { action: `comment delete ${k}/${commentId}`, payload: { commentId }, destructive: true }, async () => {
    await deps.jira.deleteComment(k, commentId);
    return { deleted: commentId };
  });
};
