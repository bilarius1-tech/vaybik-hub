/**
 * Идемпотентно создаёт сервис «Вайбик каталог» (slug=template).
 * Контейнер/compose каталога не трогаем. isDeployed=false до подъёма.
 * ServiceSeo — дефолты без ID Метрики/Вебмастера.
 */
import { prisma } from "../src/server/db";
import { ensureServiceSeo } from "../src/server/services/seo";

const DATA = {
  slug: "template",
  name: "Вайбик каталог",
  url: "https://template.vaybik.ru",
  healthUrl: "https://template.vaybik.ru/health",
  description:
    "Бесплатный каталог сервисов и сайтов. Категории, поиск, карточка, «Подробнее» на исходный сайт.",
  // Как mockup: EXTERNAL + пустые контейнеры (каталог ещё не в управлении Docker хаба).
  type: "EXTERNAL" as const,
  containerNames: [] as string[],
  isPublic: true,
  isDeployed: false,
  isProduct: true,
  publicPagePath: null as string | null,
  manageUrl: null as string | null,
  sortOrder: 7,
  tags: ["template", "catalog", "product"],
  expectedStatus: 200,
  intervalSec: 60,
  timeoutMs: 10000,
};

async function main() {
  const row = await prisma.service.upsert({
    where: { slug: DATA.slug },
    create: DATA,
    update: {
      name: DATA.name,
      url: DATA.url,
      healthUrl: DATA.healthUrl,
      description: DATA.description,
      type: DATA.type,
      containerNames: DATA.containerNames,
      isPublic: DATA.isPublic,
      isDeployed: DATA.isDeployed,
      isProduct: DATA.isProduct,
      sortOrder: DATA.sortOrder,
      tags: DATA.tags,
      expectedStatus: DATA.expectedStatus,
    },
  });
  const seo = await ensureServiceSeo(prisma, row);
  console.log(
    `✓ template id=${row.id} sortOrder=${row.sortOrder} isDeployed=${row.isDeployed} seoId=${seo.id} metrika=${seo.yandexMetrika ?? ""} webmaster=${seo.yandexWebmaster ?? ""}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
