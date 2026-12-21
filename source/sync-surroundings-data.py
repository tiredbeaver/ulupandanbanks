#!/usr/bin/env python3
"""Regenerate the offline context data after editing surroundings-data.json."""
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
data = json.loads((root / "source/surroundings-data.json").read_text(encoding="utf-8"))
if not isinstance(data.get("projects"), list) or not data["projects"]:
    raise ValueError("projects must be a non-empty list")
for project in data["projects"]:
    if project["transform"]["metresPerPixel"] <= 0:
        raise ValueError("metresPerPixel must be positive")
    if any(block["id"] < 100 for block in project["blocks"]):
        raise ValueError("Context block IDs must be >= 100")
    for wing in project["wings"]:
        if len(wing["outline"]) < 3 or wing["storeys"] < 1:
            raise ValueError("Invalid wing footprint or storey count")
text = "window.UPB_SURROUNDINGS=" + json.dumps(data, separators=(",", ":"), allow_nan=False) + ";\n"
(root / "js/surroundings-data.js").write_text(text, encoding="utf-8")
print("Updated js/surroundings-data.js")
