#!/usr/bin/env python3
"""Let `~` after a tile draw its back, in the Glyphs source and the built fonts.

Run once after exporting fonts whose source lacks these rules; safe to repeat.
"""

from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.otTables import Ligature

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "fonts/Riichi-Mahjong.glyphs"
DIGITS = "zero one two three four five six seven eight nine".split()


def sequences() -> list[list[str]]:
    """Longest first, as the shorter ones would otherwise win."""
    red = [
        ["five", suit, *marks]
        for suit in "MPSmps"
        for marks in (["asterisk", "asciitilde"], ["asciitilde", "asterisk"])
    ]
    plain = [
        [DIGITS[number], suit, "asciitilde"]
        for number in range(1, 10)
        for suit in ("MPSmps" if number > 7 else "MPSZmpsz")
    ]
    return red + plain


def update_source() -> None:
    text = SOURCE.read_text(encoding="utf-8")
    if "asciitilde by back-mahjong;" in text:
        return
    anchor = "\tsub one M hyphen by oneOfCharacters-mahjong.hor;\n"
    if text.count(anchor) != 1:
        raise ValueError("The liga feature has changed; add the rules by hand")
    rules = "".join(
        f"\tsub {' '.join(sequence)} by back-mahjong;\n" for sequence in sequences()
    )
    SOURCE.write_text(text.replace(anchor, rules + anchor), encoding="utf-8")


def update_font(path: Path) -> None:
    font = TTFont(path, recalcTimestamp=False, recalcBBoxes=False)
    [table] = [
        subtable
        for lookup in font["GSUB"].table.LookupList.Lookup
        for subtable in lookup.SubTable
        if subtable.LookupType == 4
    ]
    [back] = [
        ligature.LigGlyph
        for ligature in table.ligatures["zero"]
        if ligature.Component == ["m"]
    ]
    for first, *rest in sequences():
        ligatures = table.ligatures[first]
        if any(ligature.Component == rest for ligature in ligatures):
            continue
        ligature = Ligature()
        ligature.Component = rest
        ligature.CompCount = len(rest) + 1
        ligature.LigGlyph = back
        ligatures.append(ligature)
        ligatures.sort(key=lambda item: -len(item.Component))
    font.save(path)
    print(f"{path.relative_to(ROOT)}: {path.stat().st_size} bytes")


if __name__ == "__main__":
    update_source()
    for path in sorted(ROOT.glob("fonts/*/Riichi-Mahjong-*.[ow]*")):
        update_font(path)
