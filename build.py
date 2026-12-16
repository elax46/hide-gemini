#!/usr/bin/env python3
"""Build one zip per browser from extension/ into dist/."""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "extension"
DIST = ROOT / "dist"

# Per-browser "browser_specific_settings". None means the key is removed.
TARGETS = {
    "chrome": None,
    "edge": None,
    "firefox": {
        "gecko": {
            "id": "hide-gemini@sudoreview",
            # The first release with CSS :has(), which several hide rules need.
            "strict_min_version": "121.0",
            "data_collection_permissions": {"required": ["none"]},
        }
    },
    "safari": None,
}


# Chrome and Edge run js/background.js as a service worker (set in the source
# manifest). Firefox and Safari take background scripts instead.
SCRIPT_BACKGROUND = {"firefox", "safari"}


def main():
    base = json.loads((SOURCE / "manifest.json").read_text())
    DIST.mkdir(exist_ok=True)
    for browser, settings in TARGETS.items():
        manifest = dict(base)
        manifest.pop("browser_specific_settings", None)
        if browser in SCRIPT_BACKGROUND:
            manifest["background"] = {"scripts": ["js/update.js", "js/background.js"]}
        if settings:
            manifest["browser_specific_settings"] = settings
        # Keep versioned archives and publish stable names used by README links.
        filenames = (
            f"hide-gemini-{browser}-{base['version']}.zip",
            f"hide-gemini-{browser}.zip",
        )
        for filename in filenames:
            out = DIST / filename
            with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as archive:
                archive.writestr("manifest.json", json.dumps(manifest, indent=2) + "\n")
                for path in sorted(SOURCE.rglob("*")):
                    name = path.relative_to(SOURCE).as_posix()
                    if path.is_file() and name != "manifest.json" and not path.name.startswith("."):
                        archive.write(path, name)
            print(out.relative_to(ROOT))


if __name__ == "__main__":
    main()
