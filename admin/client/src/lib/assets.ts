export const assets = {
  logo: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663891037544/cuHpPRnvidnMSdcO.png",
  hero: "/manus-storage/async-images/nHKfgTB0Fqcb7VD8WMmzYz/image-1.webp",
  coffee: "/manus-storage/async-images/nHKfgTB0Fqcb7VD8WMmzYz/image-2.webp",
  workshop: "/manus-storage/async-images/nHKfgTB0Fqcb7VD8WMmzYz/image-3.webp",
  volunteer: "/manus-storage/volunteer-environment_6a35a694.jpg",
  // 补充服务与权益场景图
  meal: "/manus-storage/community/meal.webp",
  repair: "/manus-storage/community/repair.webp",
  health: "/manus-storage/community/health.webp",
  neighbor: "/manus-storage/community/neighbor.webp",
  festival: "/manus-storage/community/festival.webp",
  garden: "/manus-storage/community/garden.webp",
  library: "/manus-storage/community/library.webp",
  haircut: "/manus-storage/community/haircut.webp",
  vegetable: "/manus-storage/community/vegetable.webp",
  reading: "/manus-storage/community/reading.webp",
};

/** Resolve the seed catalog's portable image paths to bundled assets. */
const portableSeedNames = new Set(["neighbor", "meal", "library", "garden", "coffee", "workshop", "haircut", "vegetable", "reading", "health", "festival"]);

export function resolveCatalogAssets<T>(value: T): T {
  if (typeof value === 'string') {
    const match = /^\/images\/([a-z]+)\.webp$/.exec(value);
    if (match && portableSeedNames.has(match[1])) return assets[match[1] as keyof typeof assets] as T;
    return value;
  }
  if (Array.isArray(value)) return value.map(resolveCatalogAssets) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolveCatalogAssets(item)])) as T;
  return value;
}

export function serializeCatalogAsset(value: string): string {
  const name = (Object.keys(assets) as Array<keyof typeof assets>).find(key => portableSeedNames.has(key) && assets[key] === value);
  return name ? `/images/${name}.webp` : value;
}
