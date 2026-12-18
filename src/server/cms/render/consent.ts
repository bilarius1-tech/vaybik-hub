import { escAttr } from "./escape";

export type SiteAnalyticsRender = {
  yandexMetrika?: string | null;
  yandexWebmaster?: string | null;
  googleSearchConsole?: string | null;
  googleAnalytics?: string | null;
};

export type SiteFaviconRender = {
  ico?: string | null;
  png32?: string | null;
  appleTouch180?: string | null;
  icon192?: string | null;
  icon512?: string | null;
  manifest?: string | null;
  svg?: string | null;
};

/** Ссылки favicon/manifest для <head>. */
export function renderFaviconLinks(
  favicon: SiteFaviconRender | null | undefined,
  fallbackSvg: string,
): string {
  const hasOwn = Boolean(
    favicon &&
      (favicon.svg ||
        favicon.ico ||
        favicon.png32 ||
        favicon.appleTouch180 ||
        favicon.manifest),
  );
  // vaybik.ru без своей иконки в админке: комплект с котиком по стандарту Яндекса.
  if (!hasOwn) {
    return [
      '<link rel="icon" href="/favicon.ico?v=2" sizes="any">',
      '<link rel="icon" type="image/png" sizes="120x120" href="/favicon-120x120.png?v=2">',
      '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=2">',
      '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=2">',
      '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">',
      '<link rel="manifest" href="/site.webmanifest">',
    ].join("\n");
  }
  const parts: string[] = [];
  if (favicon?.svg) {
    parts.push(
      `<link rel="icon" href="${escAttr(favicon.svg)}" type="image/svg+xml">`,
    );
  } else {
    parts.push(
      `<link rel="icon" href="${escAttr(fallbackSvg)}" type="image/svg+xml">`,
    );
  }
  if (favicon?.ico) {
    parts.push(
      `<link rel="icon" href="${escAttr(favicon.ico)}" sizes="any">`,
    );
  }
  if (favicon?.png32) {
    parts.push(
      `<link rel="icon" type="image/png" sizes="32x32" href="${escAttr(favicon.png32)}">`,
    );
  }
  if (favicon?.appleTouch180) {
    parts.push(
      `<link rel="apple-touch-icon" sizes="180x180" href="${escAttr(favicon.appleTouch180)}">`,
    );
  }
  if (favicon?.manifest) {
    parts.push(
      `<link rel="manifest" href="${escAttr(favicon.manifest)}">`,
    );
  }
  return parts.join("\n");
}

export function renderVerificationMeta(
  analytics: SiteAnalyticsRender | null | undefined,
): string {
  const parts: string[] = [];
  const yw = analytics?.yandexWebmaster?.trim();
  const gsc = analytics?.googleSearchConsole?.trim();
  if (yw) {
    parts.push(
      `<meta name="yandex-verification" content="${escAttr(yw)}">`,
    );
  }
  if (gsc) {
    parts.push(
      `<meta name="google-site-verification" content="${escAttr(gsc)}">`,
    );
  }
  return parts.join("\n");
}

/**
 * Стандартный код Яндекс.Метрики в HTML (без cookie / баннера согласия).
 * ID — только цифры из настроек; иначе пусто. Без /js/metrika.js.
 */
export function renderYandexMetrika(
  analytics: SiteAnalyticsRender | null | undefined,
): string {
  const raw = analytics?.yandexMetrika?.trim() || "";
  if (!/^\d+$/.test(raw)) return "";
  const id = raw;
  return `<script type="text/javascript">
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
m[i].l=1*new Date();
for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
ym(${id}, "init", {clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:true});
</script>
<noscript><div><img src="https://mc.yandex.ru/watch/${id}" style="position:absolute; left:-9999px;" alt="" /></div></noscript>`;
}
