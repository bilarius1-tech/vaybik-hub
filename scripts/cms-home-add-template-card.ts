/**
 * Добавляет 5-ю карточку «Каталог сервисов и сайтов» в блок «Наши сервисы» на `/`.
 * Существующие 4 карточки и columns=3 не меняет.
 *
 * Без картинки — только черновик (--no-publish обязателен, если нет --image=).
 * Картинку не генерируем и не качаем с чужих сайтов.
 *
 *   npx tsx scripts/cms-home-add-template-card.ts --dry-run
 *   npx tsx scripts/cms-home-add-template-card.ts --no-publish
 *   npx tsx scripts/cms-home-add-template-card.ts --image=/path/to.jpg
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { parseBlockData } from "../src/server/cms/blocks";
import { processAndCreateAsset } from "../src/server/cms/media/store";
import { syncBlockMediaUsage } from "../src/server/cms/media/sync-usage";
import { publishPage } from "../src/server/cms/service";
import { bumpSiteVersion } from "../src/server/cms/site-version";
import { prisma } from "../src/server/db";

const DRY = process.argv.includes("--dry-run");
const NO_PUBLISH = process.argv.includes("--no-publish");
const imageArg = process.argv.find((a) => a.startsWith("--image="));
const IMAGE_PATH = imageArg?.slice("--image=".length) || "";

const CARD_TITLE = "Каталог сервисов и сайтов";
const CARD_TEXT =
  "Бесплатно: подборки сайтов и сервисов по категориям, поиск, можно скопировать ссылки в мессенджер.";

type CardItem = {
  title: string;
  textHtml?: string;
  text?: string;
  price?: string | null;
  image?: { mediaId: string | null; src: string | null; alt: string };
  button?: { label: string; href: string; style?: string };
};

async function ensureTemplateMedia(imagePath: string): Promise<string> {
  const existing = await prisma.mediaAsset.findFirst({
    where: {
      deletedAt: null,
      OR: [
        { originalName: { startsWith: "template-card" } },
        { title: { equals: "service-template", mode: "insensitive" } },
      ],
    },
    orderBy: { updatedAt: "desc" },
  });
  if (existing) {
    console.log(`media уже есть: ${existing.id} (${existing.originalName})`);
    return existing.id;
  }
  if (!existsSync(imagePath)) {
    throw new Error(`Файл картинки не найден: ${imagePath}`);
  }
  const buf = readFileSync(imagePath);
  const dto = await processAndCreateAsset({
    buf,
    originalName: path.basename(imagePath) || "template-card.jpg",
    title: "service-template",
    alt: CARD_TITLE,
    tags: ["services", "template", "catalog"],
  });
  console.log(
    `media загружен: ${dto.id} alreadyExists=${Boolean(dto.alreadyExists)}`,
  );
  return dto.id;
}

async function main() {
  const page = await prisma.page.findFirst({
    where: { path: "/", deletedAt: null },
    include: { blocks: { orderBy: { sortOrder: "asc" } } },
  });
  if (!page) throw new Error("Страница / не найдена");

  const hasImagePath = Boolean(IMAGE_PATH);
  if (!hasImagePath && !NO_PUBLISH && !DRY) {
    throw new Error(
      "Без --image= нельзя публиковать: укажите --no-publish или путь к картинке",
    );
  }

  let mediaId: string | null = null;
  if (DRY) {
    mediaId = hasImagePath ? "dry-media-id" : null;
  } else if (hasImagePath) {
    mediaId = await ensureTemplateMedia(IMAGE_PATH);
  } else {
    const existing = await prisma.mediaAsset.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { originalName: { startsWith: "template-card" } },
          { title: { equals: "service-template", mode: "insensitive" } },
        ],
      },
      orderBy: { updatedAt: "desc" },
    });
    mediaId = existing?.id ?? null;
    if (!mediaId) {
      console.log("картинки нет — карточка без image (черновик)");
    }
  }

  const templateItem: CardItem = {
    title: CARD_TITLE,
    textHtml: `<p>${CARD_TEXT}</p>`,
    price: "Бесплатно",
    button: {
      label: "Открыть",
      href: "https://template.vaybik.ru",
      style: "primary",
    },
  };
  if (mediaId) {
    templateItem.image = { mediaId, src: null, alt: CARD_TITLE };
  }

  const block = page.blocks.find((b) => b.type === "serviceCards");
  if (!block) throw new Error("Блок serviceCards на / не найден");

  const prev = (block.data || {}) as {
    header?: unknown;
    background?: string;
    columns?: number;
    items?: CardItem[];
  };
  const items = Array.isArray(prev.items) ? [...prev.items] : [];
  if (items.length < 4) {
    throw new Error(
      `Ожидали ≥4 карточки, сейчас ${items.length} — существующие не трогаем вслепую`,
    );
  }

  const idx = items.findIndex((it) => it.title === CARD_TITLE);
  if (idx >= 0) {
    const prevImage = items[idx]?.image;
    items[idx] = {
      ...items[idx],
      ...templateItem,
      image: templateItem.image ?? prevImage,
    };
    console.log("карточка каталога уже была — обновим");
  } else {
    items.push(templateItem);
    console.log("добавляем 5-ю карточку");
  }

  const columns = prev.columns === 2 || prev.columns === 4 ? prev.columns : 3;
  const data = parseBlockData("serviceCards", {
    header: prev.header || {
      title: "Наши сервисы",
      kicker: null,
      subtitle: null,
    },
    background: prev.background || "default",
    columns,
    items,
  }) as Prisma.InputJsonValue;

  const canPublish = !NO_PUBLISH && Boolean(mediaId);
  console.log(
    `page=${page.id} block=${block.id} items=${items.length} columns=${columns} mediaId=${mediaId ?? "none"} dry=${DRY} publish=${canPublish}`,
  );

  if (DRY) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.block.update({
      where: { id: block.id },
      data: {
        data,
        anchor: "our-services",
        isHidden: false,
      },
    });
    await syncBlockMediaUsage(tx, {
      pageId: page.id,
      blockId: block.id,
      type: "serviceCards",
      data,
    });
  });

  if (canPublish) {
    const owner = await prisma.user.findFirst({
      where: { role: "OWNER" },
      select: { id: true },
    });
    const { revision } = await publishPage(
      page.id,
      owner?.id ?? null,
      "5-я карточка: каталог сервисов",
    );
    await bumpSiteVersion(prisma, "cms.home.template-card");
    console.log(`опубликовано rev=${revision.id}`);
  } else {
    console.log(
      mediaId
        ? "без публикации (--no-publish)"
        : "без публикации: нет картинки (ждём файл)",
    );
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
