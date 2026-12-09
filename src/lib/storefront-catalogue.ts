import { templateRegistry } from "@/templates/registry";
export function isStorefrontTemplate(key: string) {
  return Boolean(templateRegistry.get(key)?.listing);
}

export function getStorefrontCatalogue(registry = templateRegistry) {
  return registry
    .list()
    .flatMap((entry) => (entry.listing ? [entry.listing] : []));
}
