const PATH_SAFE_CATALOG_ID = /^[A-Za-z0-9_-]+$/;

export function isPathSafeCatalogId(id: string): boolean {
  return PATH_SAFE_CATALOG_ID.test(id);
}
