/**
 * Client-side image compression helper for Admin CMS photo & icon uploads.
 * Keeps images crisp for mobile screens while remaining lightweight for Supabase JSON sync.
 */

export function compressImageToDataUrl(file, { maxWidth = 800, maxHeight = 800, quality = 0.76, mimeType = 'image/jpeg' } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const outputType = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl =
          outputType === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality);
        const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        resolve({ dataUrl, approxKb, width, height });
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}
