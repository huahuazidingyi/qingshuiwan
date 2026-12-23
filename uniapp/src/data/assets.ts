/**
 * 小程序本地静态资源。对应原网页原型 dist/public 下的图片。
 * 小程序内图片需使用 /static/ 开头的绝对路径。
 */
export const assets = {
  logo: "/static/img/logo.png",
  hero: "/static/img/async/image-1.webp",
  coffee: "/static/img/async/image-2.webp",
  workshop: "/static/img/async/image-3.webp",
  volunteer: "/static/img/volunteer.jpg",
  meal: "/static/img/community/meal.webp",
  repair: "/static/img/community/repair.webp",
  health: "/static/img/community/health.webp",
  neighbor: "/static/img/community/neighbor.webp",
  festival: "/static/img/community/festival.webp",
  garden: "/static/img/community/garden.webp",
  library: "/static/img/community/library.webp",
  haircut: "/static/img/community/haircut.webp",
  vegetable: "/static/img/community/vegetable.webp",
  reading: "/static/img/community/reading.webp",
}

/** Resolve the seed catalog's portable image paths to bundled assets. */
export function resolveCatalogAssets<T>(value: T): T {
  if (typeof value === 'string') {
    const match = /^\/images\/([a-z]+)\.webp$/.exec(value);
    if (match && Object.prototype.hasOwnProperty.call(assets, match[1])) return assets[match[1] as keyof typeof assets] as T;
    return value;
  }
  if (Array.isArray(value)) return value.map(resolveCatalogAssets) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolveCatalogAssets(item)])) as T;
  return value;
}
