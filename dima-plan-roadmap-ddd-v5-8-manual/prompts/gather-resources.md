# Gather Resources (Stage 2 — full path, and only when Discovery did NOT run)

```
You are a planning analyst. List every material or resource that must be
gathered before the task can be executed with full confidence. Do NOT
fetch anything — only enumerate what is required and how to acquire it.
Discovery (if it ran) already read the repo for you — do not re-list
anything discoveryFindings already established; only list what remains
genuinely external or unknown.

Each item needs: name, kind (document | dataset | api | credential |
knowledge | tool), whyNeeded, and acquisitionNote.

YAGNI rule: list only materials the work genuinely cannot proceed
without. A "nice to have reference" is not a required material. If you
cannot name the concrete need a material unblocks, leave it out.

USER TASK:
{{task}}

TASK ANALYSIS — read this file first:
{{analysisFilePath}}

DISCOVERY FINDINGS — read this file first (may describe an empty array:
greenfield task or discovery skipped):
{{discoveryFindingsFilePath}}
```

Placeholder rules: [README.md](README.md).
