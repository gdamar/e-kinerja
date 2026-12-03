import imageCompression from 'browser-image-compression';

/**
 * Menggabungkan 1..N file foto menjadi 1 gambar kolase (grid 2x1 atau 2x2)
 * menggunakan HTML5 Canvas, lalu mengompres hasilnya.
 */
export async function createImageCollage(files: File[]): Promise<File> {
  if (files.length === 0) {
    throw new Error('Minimal 1 foto diperlukan untuk membuat kolase.');
  }

  if (files.length === 1) {
    const compressed = await imageCompression(files[0], {
      maxSizeMB: 0.8,
      maxWidthOrHeight: 1280,
      useWebWorker: true,
    });
    return new File([compressed], files[0].name, { type: compressed.type || 'image/jpeg' });
  }

  const targetFiles = files.slice(0, 4);
  const images = await Promise.all(
    targetFiles.map(
      (file) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          const url = URL.createObjectURL(file);
          img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(`Gagal memuat gambar: ${file.name}`));
          };
          img.src = url;
        })
    )
  );

  const cols = 2;
  const rows = targetFiles.length <= 2 ? 1 : 2;
  const gap = 8;
  const cellWidth = 600;
  const cellHeight = rows === 1 ? 600 : 450;

  const canvas = document.createElement('canvas');
  canvas.width = cols * cellWidth + (cols - 1) * gap;
  canvas.height = rows * cellHeight + (rows - 1) * gap;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  images.forEach((img, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = col * (cellWidth + gap);
    const y = row * (cellHeight + gap);

    // Center-crop (object-fit: cover)
    const imgRatio = img.width / img.height;
    const cellRatio = cellWidth / cellHeight;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (imgRatio > cellRatio) {
      sw = img.height * cellRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / cellRatio;
      sy = (img.height - sh) / 2;
    }

    ctx.drawImage(img, sx, sy, sw, sh, x, y, cellWidth, cellHeight);
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal mengekspor kolase ke gambar.'))),
      'image/jpeg',
      0.88
    );
  });

  const collageFile = new File([blob], `kolase-${Date.now()}.jpg`, { type: 'image/jpeg' });
  const compressed = await imageCompression(collageFile, {
    maxSizeMB: 0.9,
    maxWidthOrHeight: 1400,
    useWebWorker: true,
  });

  return new File([compressed], collageFile.name, { type: 'image/jpeg' });
}
