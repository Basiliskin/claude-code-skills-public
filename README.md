# Набор скиллов: TypeScript Quality Pipeline

## Установка

Скопируй папки в директорию скиллов Claude Code:

```bash
cp -r ts-script-scaffold ts-test-generator arch-principles-audit \
      ts-compile-gate eslint-gate unit-tests-gate integration-tests-gate \
      e2e-tests-gate security-scan-gate quality-pipeline hooks-audit \
      test-coverage-guard \
      ~/.claude/skills/
```

Для командного использования — в `.claude/skills/` внутри репозитория.

## Состав

**Создание кода**
| Скилл | Назначение |
|---|---|
| `ts-script-scaffold` | Пишет TS-скрипт под задачу: слои DDD, порты, strict-типы, YAGNI-границы |
| `ts-test-generator` | Тесты на каждую экспортируемую функцию: happy/границы/ошибки/эффекты |
| `arch-principles-audit` | Аудит DDD, SOLID, KISS, DRY, YAGNI с приоритетами и патчами |
| `test-coverage-guard` | Проверяет, что у каждого изменённого файла есть тест нужного уровня и что новые экспорты покрыты (`scripts/check-tests.mjs`) |

**Ступени pipeline**
| # | Скилл | Команда-ядро |
|---|---|---|
| 1 | `ts-compile-gate` | `tsc --noEmit` |
| 2 | `eslint-gate` | `eslint . --max-warnings 0` |
| 3 | `unit-tests-gate` | `vitest run '*.unit.test.ts'` |
| 4 | `integration-tests-gate` | `vitest run '*.int.test.ts'` |
| 5 | `e2e-tests-gate` | `playwright test` / запуск CLI как процесса |
| 6 | `security-scan-gate` | `npm audit`, `gitleaks`, `semgrep` |

**Автоматизация и оркестрация**
| Скилл | Назначение |
|---|---|
| `quality-pipeline` | Прогон всех ступеней по порядку, fail-fast, сводный отчёт и вердикт по мержу |
| `hooks-audit` | Проверяет и чинит хуки: Claude Code (`.claude/settings.json`) и git (husky/lefthook/lint-staged) |

## Типовой сценарий

1. «Напиши скрипт, который …» → `ts-script-scaffold`
2. Автоматически → `ts-test-generator`
3. «Прогони проверки» → `quality-pipeline` (тянет ступени 1–6)
4. Финал → `arch-principles-audit`
5. После любой правки кода → `test-coverage-guard` (сам ловится Stop-хуком)
6. «Проверь хуки» / после добавления нового npm-скрипта → `hooks-audit`

## Где какая проверка запускается

| Проверка | Claude Code hook | git hook | CI |
|---|---|---|---|
| prettier + eslint по файлу | PostToolUse (Edit\|Write) | pre-commit (lint-staged) | — |
| tsc --noEmit | Stop | pre-push | да |
| unit-тесты | Stop | pre-push | да |
| integration / e2e | — | — | да |
| секреты | PreToolUse (запрет .env) | pre-commit (gitleaks) | да |
| наличие тестов на изменения | Stop | pre-commit | да (на весь PR) |

Настраивает это распределение `hooks-audit`.

## Соглашения, на которые опираются скиллы

- Слои: `src/domain`, `src/application`, `src/infrastructure`, `src/cli.ts`
- Именование тестов: `*.unit.test.ts`, `*.int.test.ts`, `*.e2e.test.ts`
- Зависимости внедряются через порты (интерфейсы), а не импортируются напрямую в домен/сценарии
- `strict: true` + `noUncheckedIndexedAccess` в tsconfig

Если в проекте другие соглашения — поправь пути и маски в SKILL.md соответствующих скиллов, остальное работает без изменений.

## License

MIT, see `LICENSE`. Some skills are adapted from other authors; see
`THIRD_PARTY_NOTICES.md`.
