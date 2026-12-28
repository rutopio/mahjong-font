/** The kanji of the yaku names, each followed by its other written forms. */
const VARIANTS = [
  "断斷",
  "么幺",
  "盃杯",
  "順顺",
  "槓杠",
  "気氣气",
  "貫贯",
  "帯帶带",
  "対對对",
  "頭头",
  "純纯",
  "国國",
  "無无",
  "双雙",
  "蓮莲",
  "宝寶",
  "燈灯",
  "緑綠绿",
];

const COMMON_FORM = new Map(
  VARIANTS.flatMap(([common = "", ...others]) =>
    others.map((other): [string, string] => [other, common])
  )
);

/**
 * Writes Traditional, Simplified and Japanese forms the same way, so that
 * 國士無雙 finds 国士無双 and 對對和 finds 対々和. The length stays the same.
 */
export function foldKanji(text: string): string {
  let previous = "";
  return text.replace(/./gu, (char) => {
    const folded =
      char === "々" && previous ? previous : (COMMON_FORM.get(char) ?? char);
    previous = folded;
    return folded;
  });
}
