// Каталог в духе Kagi Bangs и живого поиска atoq.ru: до пяти сайтов, ярлык !bang.
export const BANGS = [
  { bang: "gh", name: "GitHub", url: "https://github.com/search?q=%s" },
  { bang: "yt", name: "YouTube", url: "https://www.youtube.com/results?search_query=%s" },
  { bang: "w", name: "Wikipedia", url: "https://ru.wikipedia.org/w/index.php?search=%s" },
  { bang: "ya", name: "Яндекс", url: "https://yandex.ru/search/?text=%s" },
  { bang: "g", name: "Google", url: "https://www.google.com/search?q=%s" },
  { bang: "npm", name: "npm", url: "https://www.npmjs.com/search?q=%s" },
  { bang: "hf", name: "Hugging Face", url: "https://huggingface.co/search/full-text?q=%s" },
];

export function resolveSearch(text) {
  const value = String(text ?? "").trim();
  const bangMatch = value.match(/(?:^|\s)!([a-z0-9]+)\b/i);
  const named = namedSite(value);
  const bang = BANGS.find((item) => item.bang === (bangMatch?.[1] || named));
  const query = value
    .replace(/(?:^|\s)![a-z0-9]+\b/gi, " ")
    .replace(/найди( на [^ ]+)?/gi, " ")
    .replace(/поиск/gi, " ")
    .trim();
  const sites = bang ? [bang] : BANGS.slice(0, 5);
  return {
    ok: query.length > 0,
    query,
    sites: sites.map((site) => ({
      bang: site.bang,
      name: site.name,
      href: site.url.replace("%s", encodeURIComponent(query)),
    })),
    source: "atom-core bang catalog, совместимый с поиском atoq.ru и синтаксисом Kagi",
  };
}

function namedSite(text) {
  if (/github/i.test(text)) return "gh";
  if (/youtube|ютуб/i.test(text)) return "yt";
  if (/википеди/i.test(text)) return "w";
  return null;
}
