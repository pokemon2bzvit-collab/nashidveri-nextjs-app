export const productSelectionEvent = "nashi-dveri:product-selection";

export type ProductSelection = { productSlug: string; configuration: string[] };

export function publishProductSelection(productSlug: string, configuration: string[]) {
  window.dispatchEvent(new CustomEvent<ProductSelection>(productSelectionEvent, {
    detail: { productSlug, configuration },
  }));
}

export function productQuoteMessage(message: string | undefined, configuration: string[]) {
  if (!configuration.length) return message;
  const selected = `Комплектація: ${configuration.join(" · ")}`.slice(0, 398);
  return [selected, message].filter(Boolean).join("\n\n");
}
