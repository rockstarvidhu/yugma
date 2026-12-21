import { catalogueRegistry } from "@/templates/catalogue";
export function isStorefrontTemplate(key: string) {
  return Boolean(catalogueRegistry.get(key)?.listing);
}

export function getStorefrontCatalogue(registry = catalogueRegistry) {
  return registry
    .list()
    .flatMap((entry) => (entry.listing ? [entry.listing] : []));
}
