import type { CatalogLookup } from './catalog-provider.port';

type Identified = { id: { getValue(): string } };

export function lookupOf<T extends Identified>(
  items: readonly T[],
): CatalogLookup<T> {
  return {
    found: new Map(items.map((item) => [item.id.getValue(), item])),
    failed: new Map(),
  };
}

export function failedLookup(
  ids: readonly string[],
  error: Error,
): CatalogLookup<never> {
  return {
    found: new Map<string, never>(),
    failed: new Map(ids.map((id) => [id, error])),
  };
}
