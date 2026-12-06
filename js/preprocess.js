/** MNIST: white foreground on black, longest side 20px, centered by intensity mass. */
export function preprocess(source) {
  const { width, height } = source;
  const rgba = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height).data;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if ((rgba[i] + rgba[i + 1] + rgba[i + 2]) / 3 > 8) {
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
  }
  if (right < left) return null;
  const cropWidth = right - left + 1, cropHeight = bottom - top + 1;
  const scale = 20 / Math.max(cropWidth, cropHeight);
  const scaledWidth = Math.max(1, Math.round(cropWidth * scale));
  const scaledHeight = Math.max(1, Math.round(cropHeight * scale));
  // Materialize the crop before scaling: browser resampling must not depend on
  // the original drawing's position within the large canvas.
  const crop = document.createElement('canvas'); crop.width = cropWidth; crop.height = cropHeight;
  crop.getContext('2d').putImageData(source.getContext('2d').getImageData(left, top, cropWidth, cropHeight), 0, 0);
  const scratch = document.createElement('canvas'); scratch.width = scratch.height = 28;
  const context = scratch.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#000'; context.fillRect(0, 0, 28, 28);
  context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
  context.drawImage(crop, 0, 0, cropWidth, cropHeight, Math.floor((28 - scaledWidth) / 2), Math.floor((28 - scaledHeight) / 2), scaledWidth, scaledHeight);
  const data = context.getImageData(0, 0, 28, 28).data;
  let mass = 0, momentX = 0, momentY = 0;
  const gray = new Float32Array(784);
  for (let i = 0; i < 784; i++) {
    const intensity = (data[i * 4] * .299 + data[i * 4 + 1] * .587 + data[i * 4 + 2] * .114) / 255;
    gray[i] = intensity; mass += intensity; momentX += (i % 28) * intensity; momentY += Math.floor(i / 28) * intensity;
  }
  if (mass < .01) return null;
  const dx = Math.round(13.5 - momentX / mass), dy = Math.round(13.5 - momentY / mass);
  const pixels = new Float32Array(784);
  // Integer translation avoids another interpolation; black pixels provide padding.
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && nx < 28 && ny >= 0 && ny < 28) pixels[ny * 28 + nx] = gray[y * 28 + x];
  }
  return { pixels, shape: [1, 28, 28, 1], bounds: { left, top, width: cropWidth, height: cropHeight } };
}
export function renderPreview(canvas, pixels) {
  const context = canvas.getContext('2d');
  const image = context.createImageData(28, 28);
  for (let i = 0; i < 784; i++) {
    const value = pixels ? Math.round(pixels[i] * 255) : 0;
    image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = value;
    image.data[i * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}
