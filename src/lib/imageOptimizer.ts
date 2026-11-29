export interface OptimizedImageVariants {
  thumb: Blob;
  medium: Blob;
  large: Blob;
  width: number;
  height: number;
}

function resizeToBlob(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas rendering unavailable'));
      return;
    }
    ctx.drawImage(img, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          canvas.toBlob(
            (jpegBlob) => {
              if (jpegBlob) resolve(jpegBlob);
              else reject(new Error('Unable to compress image'));
            },
            'image/jpeg',
            quality
          );
        }
      },
      'image/webp',
      quality
    );
  });
}

export function optimizePropertyPhoto(file: File): Promise<OptimizedImageVariants> {
  return new Promise((resolve, reject) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
    const hasAllowedExt = /\.(jpe?g|png|webp|avif)$/i.test(file.name || '');
    if (file.type ? !allowedTypes.includes(file.type.toLowerCase()) : !hasAllowedExt) {
      reject(new Error('Please select a JPG, PNG, or WebP image.'));
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      reject(new Error('Timed out while processing image. Please try a smaller photo.'));
    }, 12000);

    img.onload = async () => {
      if (settled) return;
      try {
        if (img.width < 200 || img.height < 150) {
          settled = true;
          window.clearTimeout(timer);
          URL.revokeObjectURL(url);
          reject(new Error('Image dimensions are too small (minimum 200x150 pixels).'));
          return;
        }
        const [thumb, medium, large] = await Promise.all([
          resizeToBlob(img, 420, 0.78),
          resizeToBlob(img, 960, 0.82),
          resizeToBlob(img, 1600, 0.86),
        ]);
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        URL.revokeObjectURL(url);
        resolve({
          thumb,
          medium,
          large,
          width: img.width,
          height: img.height,
        });
      } catch (err) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      reject(new Error('Unable to read image file. Please try another photo.'));
    };
    img.src = url;
  });
}
