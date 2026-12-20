"use client";

import { Images, Palette, RotateCcw } from "lucide-react";
import { publishProductSelection } from "@/lib/product-selection";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ImageLightbox } from "@/components/image-lightbox";
import { ProductConfiguration } from "@/components/product-configuration";
import type { Product, ProductMedia, ProductOption, ProductVariant } from "@/lib/catalog";
import { getCollectionDisplayName } from "@/lib/collection-descriptions";

const normalizeSelection = (value: string | undefined) => (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("uk");
const imageStem = (image: string) => image.split("?")[0].split("/").pop()?.replace(/\.(avif|webp|png|jpe?g)$/i, "") || image;
const emptyMedia: ProductMedia[] = [];

export function ProductMediaGallery({ product }: { product: Product }) {
  const media = product.media || emptyMedia;
  // A thumbnail click must not rebuild the gallery and resync to the active decor.
  const gallery = useMemo<ProductMedia[]>(() => {
    const visualMedia = media.filter((item) => (item.kind === "main" || item.kind === "gallery")
      && !item.label?.startsWith("glass:") && !item.label?.startsWith("config:"));
    return visualMedia.length ? visualMedia : [{ kind: "main", label: product.name, image: product.image, sortOrder: 0 }];
  }, [media, product.name, product.image]);
  const visualVariants = useMemo(() => (product.variants || []).filter((variant) => Boolean(variant.image)), [product.variants]);
  const optionGroups = useMemo(() => {
    const grouped = new Map<string, ProductOption[]>();
    (product.options || []).forEach((option) => grouped.set(option.group, [...(grouped.get(option.group) || []), option]));
    return [...grouped.values()];
  }, [product.options]);
  const hasCompleteVariantCoverage = Boolean(visualVariants.length) && optionGroups.every((group) => {
    const groupKey = group[0]?.group;
    return Boolean(groupKey) && group.every((option) => visualVariants.some((variant) => normalizeSelection(variant.selections[groupKey]) === normalizeSelection(option.label)));
  }) && visualVariants.every((variant) => optionGroups.every((group) => Boolean(variant.selections[group[0]?.group || ""])));
  const variantGallery: ProductMedia[] = useMemo(() => visualVariants
    .map((variant) => ({
      kind: "gallery",
      label: Object.values(variant.selections).join(" · "),
      image: variant.image,
      sortOrder: variant.sortOrder,
    })), [visualVariants]);
  const isGlassOnlyConfiguration = Boolean(product.options?.length) && product.options!.every((option) => option.group === "glass");
  const usesGlassVariantGallery = isGlassOnlyConfiguration && variantGallery.length > 0;
  const palettes = media.filter((item) => item.kind === "palette");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [optionImage, setOptionImage] = useState<string | null>(null);
  const [activeVariant, setActiveVariant] = useState<ProductVariant | null>(null);
  const [activeOptionGroup, setActiveOptionGroup] = useState<string | null>(null);
  // Клік по мініатюрі повинен лише змінювати головне фото. Він не має
  // перемикати всю галерею на один точний варіант.
  const [selectedFromThumbnail, setSelectedFromThumbnail] = useState(false);
  const activeGlassGallery = useMemo(() => {
    const glass = activeVariant?.selections.glass;
    if (!isGlassOnlyConfiguration || !glass) return [];
    const prefix = `glass:${glass}:`;
    return media
      .filter((item) => item.kind === "gallery" && item.label?.startsWith(prefix))
      .map((item) => ({ ...item, label: item.label?.slice(prefix.length) || "Фото" }));
  }, [activeVariant?.selections.glass, isGlassOnlyConfiguration, media]);
  const activeConfigurationGallery = useMemo(() => {
    if (!activeVariant || isGlassOnlyConfiguration) return [];
    const configuration = Object.entries(activeVariant.selections)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([group, value]) => `${group}=${encodeURIComponent(value)}`)
      .join("&");
    const prefix = `config:${configuration}:`;
    return media
      .filter((item) => item.kind === "gallery" && item.label?.startsWith(prefix))
      .map((item) => ({ ...item, label: item.label?.slice(prefix.length) || "Фото" }));
  }, [activeVariant, isGlassOnlyConfiguration, media]);
  const activeVariantGallery = activeConfigurationGallery.length ? activeConfigurationGallery : activeGlassGallery;
  const usesActiveVariantGallery = !selectedFromThumbnail && activeVariantGallery.length > 0;
  // Відображаємо точні виконання під головним фото для кожної фабрики,
  // щойно виробник надав фото цих виконань. Це дає однаковий сценарій,
  // як у Rodos: мініатюра = вибір декору й головного фото.
  const usesVariantThumbnailGallery = !usesActiveVariantGallery && hasCompleteVariantCoverage && variantGallery.length > 0;
  // Ряд мініатюр відповідає останній натиснутій групі. Наприклад, після
  // натискання «Сатин» показуємо всі офіційні фото із сатиновим склом, а
  // після натискання кольору — усі фото цього декору.
  const selectedVariantThumbnailGallery = useMemo(() => {
    // Звичайний клік по мініатюрі не є вибором декору: тоді зберігаємо
    // усі доступні фото й змінюємо тільки головне фото.
    if (!usesVariantThumbnailGallery || !activeVariant || !activeOptionGroup) {
      const seen = new Set(variantGallery.map((item) => imageStem(item.image)));
      const additionalGallery = gallery.filter((item) => {
        const stem = imageStem(item.image);
        if (seen.has(stem)) return false;
        seen.add(stem);
        return true;
      });
      return [...variantGallery, ...additionalGallery];
    }
    const filterKeys = [activeOptionGroup];
    return visualVariants
      .filter((variant) => filterKeys.every((key) => normalizeSelection(variant.selections[key]) === normalizeSelection(activeVariant.selections[key])))
      .map((variant) => ({
        kind: "gallery" as const,
        label: Object.values(variant.selections).join(" · "),
        image: variant.image,
        sortOrder: variant.sortOrder,
      }));
  }, [activeOptionGroup, activeVariant, gallery, usesVariantThumbnailGallery, variantGallery, visualVariants]);
  // Галерея показує ракурси тільки одного вибраного виконання. Не змішуємо
  // фото різних кольорів чи видів полотна в один ряд мініатюр.
  const displayedGallery = usesActiveVariantGallery
    ? activeVariantGallery
    : usesGlassVariantGallery
      ? variantGallery
      : usesVariantThumbnailGallery
        ? selectedVariantThumbnailGallery
        : gallery;
  const selected = displayedGallery[selectedIndex] || displayedGallery[0];
  const displayName = product.name.toLocaleLowerCase("uk").startsWith(product.brand.toLocaleLowerCase("uk"))
    ? product.name
    : `${product.brand} ${product.name}`;
  const productImageAlt = `${product.category === "windows" ? "Вікна" : `${product.category === "entrance" ? "Вхідні" : "Міжкімнатні"} двері`} ${displayName}, колекція ${getCollectionDisplayName(product.brand, product.collection)}`;
  const handleConfigurationImage = useCallback((image: string | null, variant: ProductVariant | null, changedGroup?: string) => {
    setSelectedFromThumbnail(false);
    setOptionImage(image);
    setActiveVariant(variant);
    if (changedGroup) setActiveOptionGroup(changedGroup);
    if (!variant) setActiveOptionGroup(null);
    if (!image) {
      setSelectedIndex(0);
      return;
    }
    setSelectedIndex(0);
  }, []);
  useEffect(() => {
    if (!usesVariantThumbnailGallery || !activeVariant) return;
    const activeIndex = selectedVariantThumbnailGallery.findIndex((item) => item.image === activeVariant.image);
    setSelectedIndex(activeIndex >= 0 ? activeIndex : 0);
  }, [activeVariant, selectedVariantThumbnailGallery, usesVariantThumbnailGallery]);
  const selectConfigurationPhoto = (index: number) => {
    const variant = visualVariants[index];
    if (!variant) return;
    publishProductSelection(product.slug, Object.entries(variant.selections).filter(([, value]) => Boolean(value)).map(([group, value]) => {
      const groupLabel = optionGroups.find((options) => options[0]?.group === group)?.[0].groupLabel;
      return groupLabel ? `${groupLabel}: ${value}` : value;
    }));
    setSelectedFromThumbnail(false);
    setOptionImage(variant.image);
    setActiveVariant(variant);
    setSelectedIndex(index);
  };
  const selectGalleryPhoto = (item: ProductMedia, index: number) => {
    const variantIndex = visualVariants.findIndex((variant) => imageStem(variant.image) === imageStem(item.image));
    if (variantIndex >= 0) {
      selectConfigurationPhoto(variantIndex);
      if (usesVariantThumbnailGallery) setSelectedFromThumbnail(true);
      return;
    }
    setSelectedIndex(index);
    setOptionImage(null);
  };
  const selectActiveVariantPhoto = (index: number) => {
    const photo = activeVariantGallery[index];
    if (!photo) return;
    setOptionImage(photo.image);
    setSelectedIndex(index);
  };
  const showAllVariantThumbnails = () => {
    setActiveOptionGroup(null);
    setSelectedIndex(0);
  };
  const thumbnailCaption = (item: ProductMedia) => {
    if (usesActiveVariantGallery && activeVariant) {
      const color = activeVariant.selections.color || activeVariant.selections.finish;
      const glass = activeVariant.selections.glass;
      return [color, glass].filter(Boolean).join(" · ");
    }
    if (usesGlassVariantGallery || usesVariantThumbnailGallery) return item.label?.trim() || "";
    const variant = visualVariants.find((entry) => imageStem(entry.image) === imageStem(item.image));
    if (variant) return Object.values(variant.selections).filter(Boolean).join(" · ");
    const label = item.label?.trim() || "";
    return label.toLocaleLowerCase("uk") === product.name.toLocaleLowerCase("uk")
      || /^(?:головне фото|фото(?:\s*\d+)?|основне фото)$/iu.test(label) ? "" : label;
  };
  const shownImage = optionImage || selected.image;
  const shownPhoto = displayedGallery.find((item) => item.image === shownImage)
    || variantGallery.find((item) => item.image === shownImage)
    || selected;
  const shownCaption = thumbnailCaption(shownPhoto);
  const selectedImageAlt = shownCaption ? `${productImageAlt} — ${shownCaption}` : productImageAlt;

  return <div className="min-w-0 max-w-full">
    <div className="aspect-[4/5] overflow-hidden rounded-[2rem] bg-[#f7f5f1] p-5 sm:p-8">
      <ImageLightbox src={shownImage} alt={selectedImageAlt} caption={shownCaption} className="h-full w-full" imageClassName="h-full w-full object-contain" />
    </div>
    {(displayedGallery.length > 1 || (Boolean(activeVariant) && (usesActiveVariantGallery || usesVariantThumbnailGallery))) && <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1">
      {displayedGallery.map((item, index) => {
        const caption = thumbnailCaption(item);
        const isVariantGallery = usesGlassVariantGallery || usesVariantThumbnailGallery;
        return <button
          type="button"
          key={`${item.image}-${index}`}
          aria-label={`${isVariantGallery ? "Обрати фото варіанту" : "Обрати фото"}: ${caption || item.label || index + 1}`}
          onClick={() => usesActiveVariantGallery
            ? selectActiveVariantPhoto(index)
            : usesVariantThumbnailGallery
              ? selectGalleryPhoto(item, index)
              : usesGlassVariantGallery
                ? selectConfigurationPhoto(index)
                : selectGalleryPhoto(item, index)}
          className="w-24 shrink-0 text-left"
        >
          <span className={`flex h-20 w-full overflow-hidden rounded-lg border-2 bg-[#f7f5f1] p-1 transition ${selectedIndex === index ? "border-clay" : "border-transparent hover:border-stone-300"}`}>
            <img src={item.image} alt="" className="h-full w-full object-contain" />
          </span>
          {caption && <span className="mt-1 block line-clamp-2 text-center text-xs font-medium leading-4 text-stone-700" title={caption}>{caption}</span>}
        </button>;
      })}
    </div>}
    {usesVariantThumbnailGallery && activeOptionGroup && <button type="button" onClick={showAllVariantThumbnails} className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-clay transition hover:bg-sand hover:text-ink"><RotateCcw size={14} /> Усі декори</button>}
    {palettes.length > 0 && <section className="mt-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-bold text-ink"><Palette size={17} className="text-clay" /> Кольори та декори</div>
      <p className="mt-1.5 text-xs leading-5 text-stone-600">Оберіть декор під час консультації — наявність і термін виготовлення підтвердить менеджер.</p>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
        {palettes.map((item, index) => <div key={`${item.image}-${index}`} className="w-24 shrink-0"><ImageLightbox src={item.image} alt={item.label || "Палітра кольорів"} caption={item.label || undefined} className="h-20 w-24 rounded-lg bg-sand" imageClassName="h-full w-full rounded-lg object-cover" /><p className="mt-1 line-clamp-2 text-xs font-semibold text-stone-700">{item.label || "Палітра"}</p></div>)}
      </div>
    </section>}
    {!usesVariantThumbnailGallery && <ProductConfiguration options={product.options || []} variants={product.variants || []} onImageChange={handleConfigurationImage} activeVariant={activeVariant} previewImage={optionImage || selected.image} productName={product.name} productBrand={product.brand} productSlug={product.slug} />}
    {(displayedGallery.length > 1 || (Boolean(activeVariant) && (usesActiveVariantGallery || usesVariantThumbnailGallery))) && <p className="mt-3 flex items-center gap-2 text-xs font-medium text-stone-500"><Images size={15} /> {usesActiveVariantGallery ? "Фото обраного виконання." : usesGlassVariantGallery ? "Фото доступних виконань скла." : usesVariantThumbnailGallery ? "Фото доступних виконань обраного декору." : "Натисніть мініатюру, щоб переглянути варіант."}</p>}
  </div>;
}
