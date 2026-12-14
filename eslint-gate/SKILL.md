---
name: eslint-gate
description: Ступень 2 pipeline — запускает ESLint с type-aware правилами, настраивает flat config, чинит нарушения по сути и следит за границами слоёв (import/no-restricted-paths). Используй этот скилл всегда, когда речь про ESLint, линтер, code style, правила импортов, "почисти код", а также сразу после успешной компиляции TypeScript.
---

# Gate 2 — ESLint

Компилятор проверяет типы, линтер — намерения. Здесь же дёшево обеспечивается архитектурная дисциплина: правило импортов ловит нарушение слоёв мгновенно, тогда как аудит вручную — раз в неделю.

## Команда

```bash
npx eslint . --max-warnings 0
npx eslint . --fix          # только после того, как посмотрел, что именно чинится
```

`--max-warnings 0` принципиально: warning, который никто не чинит, — это шум, который прячет реальные проблемы.

## Конфиг (flat config, eslint.config.js)

```js
import tseslint from 'typescript-eslint';
import importPlugin from 'eslint-plugin-import';

export default tseslint.config(
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true } },
    plugins: { import: importPlugin },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'complexity': ['error', 10],
      'max-depth': ['error', 3],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true }],
      'no-console': ['error', { allow: ['error'] }],
      'import/no-cycle': 'error',
      // граница слоёв: домен не знает о технологиях
      'import/no-restricted-paths': ['error', { zones: [
        { target: './src/domain', from: './src/infrastructure' },
        { target: './src/domain', from: './src/application' },
        { target: './src/application', from: './src/infrastructure' },
      ]}],
    },
  },
  { files: ['**/*.test.ts'], rules: { 'max-lines-per-function': 'off' } },
);
```

`strictTypeChecked` требует type information — поэтому ступень идёт после компиляции.

Форматирование не тащи в ESLint: `npx prettier --check .` отдельно, это не предмет спора.

## Как чинить

Разбирай по категориям, а не подряд:

1. **Потенциальные баги** (`no-floating-promises`, `no-misused-promises`, `switch-exhaustiveness-check`) — чинить всегда и вручную. Забытый `await` — это будущий ночной инцидент.
2. **Границы слоёв** (`no-restricted-paths`, `no-cycle`) — это архитектура. Чинить переносом зависимости в порт, а не отключением правила.
3. **Сложность** (`complexity`, `max-depth`, `max-lines-per-function`) — сигнал KISS/SRP: извлеки функцию, применяй ранний возврат.
4. **Стиль** — `--fix`.

Подавление правила допустимо только точечно, с причиной:

```ts
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- внешний SDK без типов, валидируем ниже
```

Файловые `/* eslint-disable */` без обоснования — отклоняй.

## Выход ступени

Зелёный (0 errors, 0 warnings) → переход к `unit-tests-gate`.
Красный → отчёт: правило, файл:строка, категория, предложенное исправление. Отдельно перечисли все добавленные `eslint-disable` — это долг.
