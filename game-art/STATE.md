# art/art.json

```json
{
  "game": "reverse-towers",
  "approved": false,
  "style": [
    "Dark navy background #080B14, ...",
    "..."
  ],
  "assets": [
    {
      "id": "store-icon",
      "kind": "store",
      "size": "512x512",
      "description": "…",
      "source": "tool/make_icons_test.dart",
      "notes": ["eyes bigger"],
      "tries": [
        { "v": 1, "site": "gemini", "prompt": "…full prompt sent…", "file": "art/store/store-icon-v1.png", "saved": true }
      ],
      "chosen": 1,
      "final": "art/store/store-icon.png"
    }
  ]
}
```

- `kind`: `store` (ships, gets a `final` at exact `size`) or `idea` (look reference only, no `final`).
- `source`: the file the description was built from, so a redraw knows where to look.
- `notes`: the user's changes from `redo`, oldest first; every later prompt includes all of them.
- `tries` is append-only: files of old tries stay on disk.
- `chosen`: a `v` number or `null`.
