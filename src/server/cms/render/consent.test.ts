import { describe, expect, it } from "vitest";
import {
  renderVerificationMeta,
  renderYandexMetrika,
} from "./consent";
import { renderSiteDocument } from "./document";

describe("yandex metrika", () => {
  it("без ID Метрики — пусто", () => {
    expect(renderYandexMetrika({ yandexMetrika: null })).toBe("");
    expect(renderYandexMetrika({ yandexMetrika: "" })).toBe("");
    expect(renderYandexMetrika({ yandexMetrika: "abc" })).toBe("");
  });

  it("с ID — стандартный ym/tag.js/watch, без баннера и metrika.js", () => {
    const html = renderYandexMetrika({ yandexMetrika: "12345678" });
    expect(html).toContain('ym(12345678, "init"');
    expect(html).toContain("https://mc.yandex.ru/metrika/tag.js");
    expect(html).toContain("https://mc.yandex.ru/watch/12345678");
    expect(html).toContain("webvisor:true");
    expect(html).not.toContain("vaybik-consent");
    expect(html).not.toContain("/js/metrika.js");
    expect(html).not.toContain("vaybik_analytics_consent");
  });

  it("public HTML: metrika + verification, без баннера", () => {
    const html = renderSiteDocument({
      mode: "public",
      title: "Главная",
      path: "/",
      template: "home",
      blocks: [],
      nav: [],
      assetsOrigin: "https://vaybik.ru",
      siteOrigin: "https://vaybik.ru",
      domain: {
        analytics: {
          yandexWebmaster: "bfbde96271db1e6a",
          googleSearchConsole: "gsc-token",
          yandexMetrika: "114772632",
        },
        privacyUrl: "https://chat.vaybik.ru/privacy",
      },
    });
    expect(html).toContain(
      'name="yandex-verification" content="bfbde96271db1e6a"',
    );
    expect(html).toContain(
      'name="google-site-verification" content="gsc-token"',
    );
    expect(html).toContain('ym(114772632, "init"');
    expect(html).toContain("https://mc.yandex.ru/metrika/tag.js");
    expect(html).toContain("https://mc.yandex.ru/watch/114772632");
    expect(html).not.toContain("vaybik-consent");
    expect(html).not.toContain("/js/metrika.js");
  });

  it("preview — без Метрики даже с ID", () => {
    const html = renderSiteDocument({
      mode: "preview",
      title: "Черновик",
      path: "/",
      template: "home",
      blocks: [],
      nav: [],
      assetsOrigin: "https://vaybik.ru",
      siteOrigin: "https://vaybik.ru",
      banner: "preview",
      domain: {
        analytics: { yandexMetrika: "114772632" },
      },
    });
    expect(html).not.toContain("mc.yandex.ru");
    expect(html).not.toContain("ym(");
  });
});

describe("renderVerificationMeta", () => {
  it("пустой — пустая строка", () => {
    expect(renderVerificationMeta(null)).toBe("");
  });
});
