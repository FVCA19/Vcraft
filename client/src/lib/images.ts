const LOCAL_IMAGE_PREFIX = '/src/assets/images/';

/** Use generated local thumbnails for demo cards; real API records provide thumbUrl. */
export function thumbnailForImage(image: string, fallback?: string): string {
  const localImage = image.startsWith(LOCAL_IMAGE_PREFIX) ? image : fallback;
  if (localImage?.startsWith(LOCAL_IMAGE_PREFIX) && localImage.endsWith('.jpg')) {
    return localImage.replace(/\.jpg$/, '_thumb.webp');
  }
  return image;
}
