import tseslint from 'typescript-eslint';

const forbid = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: patterns.map((group) => ({ group: [group], message: `Layer violation: ${group}` })) }],
});

const nodeBuiltins = ['node:*', 'fs', 'path', 'os', 'child_process', 'http', 'https'];

export default tseslint.config(
  { ignores: ['node_modules', 'dist'] },
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: { parserOptions: { project: './tsconfig.json', tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  // domain: pure. No infra, no application, no cli, no node, no third-party IO.
  { files: ['src/**/domain/**/*.ts'], rules: forbid('**/application/**', '**/infrastructure/**', '**/cli/**', ...nodeBuiltins, 'commander') },
  // application: ports only. No infrastructure, no cli, no node.
  { files: ['src/**/application/**/*.ts'], rules: forbid('**/infrastructure/**', '**/cli/**', ...nodeBuiltins, 'commander') },
  // infrastructure: may use node, may not reach into cli.
  { files: ['src/**/infrastructure/**/*.ts'], rules: forbid('**/cli/**', 'commander') },
  // contexts: tracking must not import access internals (it receives a client through a port).
  { files: ['src/tracking/**/*.ts'], rules: forbid('**/access/**') },
  { files: ['src/access/**/*.ts'], rules: forbid('**/tracking/**') },
  { files: ['tests/**/*.ts', 'vitest.config.ts', 'eslint.config.js'], extends: [tseslint.configs.disableTypeChecked] },
);
