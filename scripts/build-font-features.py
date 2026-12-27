#!/usr/bin/env python3
"""Compile the features, palettes and version of the Glyphs source into the built fonts.

For changes that touch no outline, so that the fonts need no new export.
Run scripts/extract-tiles.py afterwards.
"""

import re
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.C_P_A_L_ import Color

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "fonts/Riichi-Mahjong.glyphs"
# Exported names that no ligature reveals.
RENAMED = {
    "enspace": "uni2002",
    "space-han": "uni3000",
    "space-han.half": "uni3000.half",
    "space-han.double": "uni3000.double",
}


def without_comments(code: str) -> str:
    return re.sub(r"#.*", "", code)


def read_features(source: str) -> str:
    """The shared code and the features, as one feature file."""
    start = source.index("\nfeaturePrefixes = (")
    block = source[start : source.index("\nfontMaster = (", start)]
    parts = [
        body if kind == "name" else f"feature {name} {{\n{body}\n}} {name};"
        for body, kind, name in re.findall(
            r'\ncode = "((?:[^"\\]|\\.)*)";\n(name|tag) = (\w+);', block
        )
    ]
    return without_comments("\n".join(parts))


def read_palettes(source: str) -> list[list[Color]]:
    block = re.search(r'name = "Color Palettes";\nvalue = \(\n(.*?)\n\);', source, re.S)
    palettes = []
    for palette in block[1].split("\n),\n(\n"):
        colors = []
        for color in re.findall(r"\(([\d,]+)\)", palette):
            *channels, alpha = map(int, color.split(","))
            red, green, blue = channels if len(channels) == 3 else channels * 3
            colors.append(Color(red=red, green=green, blue=blue, alpha=alpha))
        palettes.append(colors)
    return palettes


def read_version(source: str) -> tuple[int, int]:
    major, minor = (
        int(re.search(rf"^version{part} = (\d+);", source, re.M)[1])
        for part in ("Major", "Minor")
    )
    return major, minor


def ligatures_of(font: TTFont) -> dict[tuple[str, ...], str]:
    return {
        (first, *ligature.Component): ligature.LigGlyph
        for lookup in font["GSUB"].table.LookupList.Lookup
        for subtable in lookup.SubTable
        if subtable.LookupType == 4
        for first, items in subtable.ligatures.items()
        for ligature in items
    }


def exported_names(code: str, font: TTFont) -> dict[str, str]:
    """Match source names to exported ones through the ligatures they share."""
    built = ligatures_of(font)
    names = dict(RENAMED)
    for parts, target in re.findall(r"^\s*sub ([^']+?) by ([\w.-]+);", code, re.M):
        if exported := built.get(tuple(parts.split())):
            names[target] = exported
    return names


def update_font(
    path: Path, code: str, palettes: list[list[Color]], version: tuple[int, int]
) -> None:
    font = TTFont(path, recalcTimestamp=False, recalcBBoxes=False)
    names = exported_names(code, font)
    code = re.sub(
        r"[A-Za-z][\w.-]*", lambda match: names.get(match[0], match[0]), code
    )
    before = ligatures_of(font)
    del font["GSUB"]
    addOpenTypeFeaturesFromString(font, code, tables=["GSUB"])
    after = ligatures_of(font)
    if missing := {key for key in before if after.get(key) != before[key]}:
        raise ValueError(f"{path.name} would lose ligatures: {missing}")

    if "CPAL" in font:
        table = font["CPAL"]
        if table.palettes[0] != palettes[0]:
            raise ValueError(f"{path.name} has another default palette")
        table.palettes = palettes
        table.version = 0

    major, minor = version
    label = f"{major}.{minor // 100}"
    font["head"].fontRevision = major + minor / 1000
    font["CFF "].cff.topDictIndex[0].version = f"{major:03}.{minor:03}"
    for record in font["name"].names:
        if record.nameID == 5:
            record.string = label
        elif record.nameID == 3:
            record.string = re.sub(r"[\d.]+$", label, str(record))
    font.save(path)
    print(f"{path.relative_to(ROOT)}: {label}, {path.stat().st_size} bytes")


if __name__ == "__main__":
    text = SOURCE.read_text(encoding="utf-8")
    for font_path in sorted(ROOT.glob("fonts/*/Riichi-Mahjong-*.[ow]*")):
        update_font(font_path, read_features(text), read_palettes(text), read_version(text))
