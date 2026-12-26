#!/usr/bin/env python3
"""Validate the editable model data and regenerate the offline JavaScript data file."""
import json
import math
from pathlib import Path

root = Path(__file__).resolve().parent.parent
source = root / "source" / "model-data.json"

def finite_values(value):
    if isinstance(value, dict):
        return all(finite_values(v) for v in value.values())
    if isinstance(value, list):
        return all(finite_values(v) for v in value)
    return not isinstance(value, (int, float)) or math.isfinite(value)

try:
    data = json.loads(source.read_text(encoding="utf-8"))
    assert finite_values(data), "Data contains non-finite numeric values."
    units = [u for pair in data["pairs"] for u in pair["units"]]
    assert len(units) == len(set(units)), "Duplicate flat-stack numbers."
    counts = {name: {3: 0, 4: 0} for name in data["blocks"]}
    for pair in data["pairs"]:
        assert pair["block"] in counts, "Unknown block."
        assert pair["firstResidential"] <= pair["storeys"], "First floor exceeds roof height."
        assert len(pair["outline"]) >= 3, "Footprint requires at least three vertices."
        assert pair["rooms"] in (3, 4), "Flat type must be three- or four-room."
        openings = pair.get("windows", [])
        assert len(openings) > 0, "Every paired wing needs an explicit window schedule."
        w1 = [o for o in openings if o["kind"] in ("W1", "halfHeight")]
        assert len(w1) == 2 * pair["rooms"], "Outward opening count must match the source-based flat-type template."
        for o in openings:
            assert o["unit"] in pair["units"], "Opening assigned to the wrong paired wing."
            assert o["width"] > 0 and o["height"] > 0 and o["sill"] >= 0, "Invalid window dimensions."
            normal = o["normal"]
            facing = sum(normal[i] * pair["outward"][i] for i in range(2))
            assert facing > 0.6 if o["kind"] in ("W1", "halfHeight") else abs(facing) < 0.2, "Window faces a corridor or is not on its specified façade."
        rule = data.get("lowRiseWindowRule", {})
        if pair["block"] in rule.get("blocks", []):
            assert sum(o["kind"] == "W1" for o in openings) == 2, "Low-rise pair must retain exactly two full-height windows."
            for o in openings:
                if o["kind"] == "halfHeight":
                    assert o["height"] == rule["halfHeightMetres"] and o["sill"] == rule["halfHeightSillMetres"], "Half-height schedule is inconsistent."
        elif rule:
            assert not any(o["kind"] == "halfHeight" for o in openings), "Do not shorten other blocks."
        floors = range(pair["firstResidential"], pair["storeys"] + 1)
        n = sum(1 for f in floors if not (pair["storeys"] >= 33 and f in (17, 34)))
        counts[pair["block"]][pair["rooms"]] += n * len(pair["units"])
    for name, block in data["blocks"].items():
        assert counts[name][3] == block["room3"], f"{name}: three-room schedule does not reconcile."
        assert counts[name][4] == block["room4"], f"{name}: four-room schedule does not reconcile."
        assert sum(counts[name].values()) == block["total"], f"{name}: total does not reconcile."
    out = root / "js" / "data.js"
    out.write_text("window.UPB_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + ";\n", encoding="utf-8")
    print(f"Validated {len(data['blocks'])} blocks, {len(data['pairs'])} paired wings, {len(units)} stacks and {sum(b['total'] for b in data['blocks'].values())} flats.")
    print(f"Updated {out}")
except (OSError, ValueError, KeyError, TypeError, AssertionError) as error:
    raise SystemExit(f"Data validation failed; no valid output should be assumed: {error}")
