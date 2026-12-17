const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu;

const COMMON = new Set(
  ("a about an and any are as at be been but by can could did do does for from had has have " +
   "how i if in into is it its many me much my not of on or our should so some that the their " +
   "them then there these they this those to was we were what when where which who why will " +
   "with would you your " +
   "को का की मा ले र छ हो के यो त्यो पनि लाई बाट छन् गर्ने कसरी किन").split(" ")
);

export function root(word) {
  if (!/^[a-z]+$/.test(word) || word.length < 4) return word;
  let stem = word;
  if (stem.endsWith("ies") && stem.length > 4) stem = stem.slice(0, -3) + "y";
  else if (/(?:ss|sh|ch|x|z)es$/.test(stem)) stem = stem.slice(0, -2);
  else if (/[^su]s$/.test(stem)) stem = stem.slice(0, -1);
  const shorter = stem.replace(/(?:ing|ed)$/, "");
  if (shorter.length >= 3) stem = shorter;
  return stem.length >= 4 && stem.endsWith("e") ? stem.slice(0, -1) : stem;
}

export function words(text) {
  return (text.normalize("NFC").toLowerCase().match(WORD) ?? [])
    .filter(word => !COMMON.has(word))
    .map(shown => ({ key: root(shown), shown }));
}
