#!/usr/bin/env node
import { Command } from 'commander';
import { registerAttachmentCommands } from './cli/commands/attachment.js';
import { registerCommentCommands } from './cli/commands/comment.js';
import { registerIssueCommands } from './cli/commands/issue.js';
import { registerLinkCommands } from './cli/commands/link.js';
import { registerMiscCommands } from './cli/commands/misc.js';
import { registerProfileCommands } from './cli/commands/profile.js';
import { Runtime } from './cli/runtime.js';

const program = new Command('jira')
  .description('Jira Cloud CLI for Claude Code. Output is JSON unless --pretty.')
  .option('-p, --profile <name>', 'profile to use (else JIRA_* env, JIRA_PROFILE, .jira-profile, default)')
  .option('--pretty', 'human-readable output')
  .option('--dry-run', 'show what a write would do without doing it')
  .option('--yes', 'confirm a destructive command')
  .enablePositionalOptions()
  .passThroughOptions(false)
  .configureOutput({ writeErr: () => undefined })
  .exitOverride((e) => {
    if (e.code === 'commander.helpDisplayed' || e.code === 'commander.version' || e.code === 'commander.help') process.exit(0);
    process.stderr.write(JSON.stringify({ code: 'USAGE', message: e.message.trim(), hint: 'jira --help' }) + '\n');
    process.exit(1);
  });

const rt = new Runtime(program);
registerProfileCommands(program, rt);
registerIssueCommands(program, rt);
registerCommentCommands(program, rt);
registerLinkCommands(program, rt);
registerAttachmentCommands(program, rt);
registerMiscCommands(program, rt);

await program.parseAsync(process.argv);
