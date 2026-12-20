const ASSET_URLS = [
  new URL('../../assets/poster.jpg', import.meta.url).href,
  new URL('../../assets/bowls.jpg', import.meta.url).href,
  new URL('../../assets/cups.webp', import.meta.url).href,
  new URL('../../assets/screens.jpg', import.meta.url).href,
];

export function loadAssets() {
  return Promise.all(
    ASSET_URLS.map(
      src =>
        new Promise(resolve => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        })
    )
  );
}
