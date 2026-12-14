#!/usr/bin/env python3
"""Validate a fastlane Play Store listing (texts + images) for every locale.

Usage: python3 validate_listing.py [metadata_dir] [--fix]
  metadata_dir  default: fastlane/metadata/android
  --fix         strip alpha channel from screenshots / feature graphic (needs Pillow)

Exit code 1 if any error. Warnings don't fail.
No third-party dependencies unless --fix is used.
"""
import pathlib
import struct
import sys

TEXT_LIMITS = {
    "title.txt": 30,
    "short_description.txt": 80,
    "full_description.txt": 4000,
}
CHANGELOG_LIMIT = 500
SCREENSHOT_DIRS = ["phoneScreenshots", "sevenInchScreenshots", "tenInchScreenshots",
                   "tvScreenshots", "wearScreenshots"]
MB = 1024 * 1024


def image_info(path: pathlib.Path):
    """Return (format, width, height, has_alpha) or None, for PNG/JPEG."""
    with path.open("rb") as f:
        head = f.read(32)
        if head[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", head[16:24])
            color_type = head[25]
            alpha = color_type in (4, 6)
            if not alpha:  # palette PNG with tRNS chunk also has transparency
                f.seek(8)
                while True:
                    hdr = f.read(8)
                    if len(hdr) < 8:
                        break
                    length, ctype = struct.unpack(">I4s", hdr)
                    if ctype == b"tRNS":
                        alpha = True
                        break
                    if ctype == b"IDAT":
                        break
                    f.seek(length + 4, 1)
            return "png", w, h, alpha
        if head[:2] == b"\xff\xd8":
            f.seek(2)
            while True:
                marker = f.read(2)
                if len(marker) < 2 or marker[0] != 0xFF:
                    return None
                if marker[1] in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    f.read(3)
                    h, w = struct.unpack(">HH", f.read(4))
                    return "jpeg", w, h, False
                (length,) = struct.unpack(">H", f.read(2))
                f.seek(length - 2, 1)
    return None


def strip_alpha(path: pathlib.Path) -> bool:
    try:
        from PIL import Image
    except ImportError:
        return False
    im = Image.open(path)
    bg = Image.new("RGB", im.size, (255, 255, 255))
    rgba = im.convert("RGBA")
    bg.paste(rgba, mask=rgba.split()[3])
    bg.save(path, "PNG")
    return True


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    fix = "--fix" in sys.argv
    root = pathlib.Path(args[0] if args else "fastlane/metadata/android")
    if not root.is_dir():
        print(f"✗ {root} not found. Run `bundle exec fastlane android pull_listing` first.")
        return 1

    errors, warnings = [], []
    err = lambda m: errors.append(m)
    warn = lambda m: warnings.append(m)

    locales = sorted(p for p in root.iterdir() if p.is_dir())
    if not locales:
        err(f"No locale folders in {root}")

    for loc in locales:
        name = loc.name
        # --- text
        for fname, limit in TEXT_LIMITS.items():
            p = loc / fname
            if not p.exists():
                if fname != "full_description.txt" or name == locales[0].name:
                    warn(f"{name}/{fname} missing (Play falls back to default language)")
                continue
            text = p.read_text(encoding="utf-8").rstrip("\n")
            n = len(text)
            if n > limit:
                err(f"{name}/{fname}: {n} chars > {limit}")
            if n == 0:
                err(f"{name}/{fname}: empty")
            if fname == "title.txt" and (text.isupper() and len(text) > 3):
                warn(f"{name}/title.txt is ALL CAPS (Play metadata policy)")
            for bad in ("#1", "best app", "free download", "download now"):
                if bad in text.lower():
                    warn(f"{name}/{fname}: contains '{bad}' (likely Play metadata policy issue)")
        for cl in sorted((loc / "changelogs").glob("*.txt")):
            n = len(cl.read_text(encoding="utf-8").rstrip("\n"))
            if n > CHANGELOG_LIMIT:
                err(f"{name}/changelogs/{cl.name}: {n} chars > {CHANGELOG_LIMIT}")

        images = loc / "images"
        if not images.is_dir():
            continue

        # --- icon
        for icon in images.glob("icon.*"):
            info = image_info(icon)
            if not info or info[0] != "png":
                err(f"{name}/images/{icon.name}: must be PNG")
            elif info[1:3] != (512, 512):
                err(f"{name}/images/{icon.name}: {info[1]}x{info[2]}, must be 512x512")
            if icon.stat().st_size > 1 * MB:
                err(f"{name}/images/{icon.name}: > 1 MB")

        # --- feature graphic
        for fg in images.glob("featureGraphic.*"):
            info = image_info(fg)
            if not info:
                err(f"{name}/images/{fg.name}: must be PNG or JPEG")
                continue
            if info[1:3] != (1024, 500):
                err(f"{name}/images/{fg.name}: {info[1]}x{info[2]}, must be 1024x500")
            if info[3]:
                if fix and strip_alpha(fg):
                    warn(f"{name}/images/{fg.name}: alpha removed")
                else:
                    err(f"{name}/images/{fg.name}: has alpha channel (use --fix)")
            if fg.stat().st_size > 15 * MB:
                err(f"{name}/images/{fg.name}: > 15 MB")

        # --- screenshots
        for d in SCREENSHOT_DIRS:
            sdir = images / d
            if not sdir.is_dir():
                continue
            shots = sorted(p for p in sdir.iterdir() if p.is_file() and not p.name.startswith("."))
            if d == "phoneScreenshots" and 0 < len(shots) < 2:
                err(f"{name}/{d}: {len(shots)} screenshot(s), need at least 2")
            if len(shots) > 8:
                err(f"{name}/{d}: {len(shots)} screenshots, max 8")
            for s in shots:
                rel = f"{name}/{d}/{s.name}"
                info = image_info(s)
                if not info:
                    err(f"{rel}: must be PNG or JPEG")
                    continue
                _, w, h, alpha = info
                short, long_ = min(w, h), max(w, h)
                if short < 320 or long_ > 3840:
                    err(f"{rel}: {w}x{h}, sides must be 320–3840 px")
                if long_ > 2 * short:
                    err(f"{rel}: {w}x{h}, aspect ratio over 2:1")
                if d == "phoneScreenshots" and short < 1080:
                    warn(f"{rel}: short side {short}px < 1080 (not eligible for promotion features)")
                if s.stat().st_size > 8 * MB:
                    err(f"{rel}: > 8 MB")
                if alpha:
                    if fix and strip_alpha(s):
                        warn(f"{rel}: alpha removed")
                    else:
                        err(f"{rel}: has alpha channel (use --fix)")

    print(f"Checked {len(locales)} locale(s) in {root}")
    for w in warnings:
        print(f"  ! {w}")
    for e in errors:
        print(f"  ✗ {e}")
    if errors:
        print(f"{len(errors)} error(s)")
        return 1
    print("Listing OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
