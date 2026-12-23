export interface SampleAsset {
  id: string;
  name: string;
  width: number;
  height: number;
  dataUrl: string;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  return [canvas, ctx];
}

function drawCompassBadge(): SampleAsset {
  const [c, ctx] = makeCanvas(512);
  ctx.save();
  ctx.translate(256, 256);

  // Outer notched dark ring
  ctx.beginPath();
  const outer = 196;
  const inner = 172;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#F25C3B';
  ctx.fill();

  // Inner dark disc
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.fillStyle = '#181B22';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#F7EFE6';
  ctx.stroke();

  // Four-point star
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 116 : 36;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#F7EFE6';
  ctx.fill();

  // Center dot
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#F25C3B';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#181B22';
  ctx.fill();

  ctx.restore();
  return {
    id: 'sample-compass',
    name: 'Compass-Badge.png',
    width: 512,
    height: 512,
    dataUrl: c.toDataURL('image/png'),
  };
}

function drawPaperPlane(): SampleAsset {
  const [c, ctx] = makeCanvas(512);
  ctx.save();
  ctx.translate(256, 256);

  // Subtle shadow circle backdrop offset
  ctx.beginPath();
  ctx.arc(-8, 8, 178, 0, Math.PI * 2);
  ctx.fillStyle = '#202634';
  ctx.fill();

  // Ring accent
  ctx.beginPath();
  ctx.arc(-8, 8, 178, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#38BDF8';
  ctx.stroke();

  // Paper plane body
  ctx.save();
  ctx.rotate(-0.18);
  // Top wing
  ctx.beginPath();
  ctx.moveTo(132, -20);
  ctx.lineTo(-124, -76);
  ctx.lineTo(-56, 12);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Fold shadow
  ctx.beginPath();
  ctx.moveTo(132, -20);
  ctx.lineTo(-56, 12);
  ctx.lineTo(-34, 86);
  ctx.closePath();
  ctx.fillStyle = '#94A3B8';
  ctx.fill();

  // Bottom wing
  ctx.beginPath();
  ctx.moveTo(132, -20);
  ctx.lineTo(-34, 86);
  ctx.lineTo(-4, 24);
  ctx.closePath();
  ctx.fillStyle = '#F25C3B';
  ctx.fill();

  // Crisp highlight crease
  ctx.beginPath();
  ctx.moveTo(132, -20);
  ctx.lineTo(-56, 12);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  ctx.restore();
  ctx.restore();
  return {
    id: 'sample-plane',
    name: 'Paper-Plane.png',
    width: 512,
    height: 512,
    dataUrl: c.toDataURL('image/png'),
  };
}

function drawCoffeeSticker(): SampleAsset {
  const [c, ctx] = makeCanvas(512);
  ctx.save();
  ctx.translate(256, 272);

  // Sticker white die-cut outline backdrop
  ctx.beginPath();
  ctx.roundRect(-158, -110, 316, 244, 56);
  ctx.fillStyle = '#FAF7F2';
  ctx.fill();

  // Handle
  ctx.beginPath();
  ctx.arc(112, 8, 52, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1E1B18';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(112, 8, 52, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#F59E0B';
  ctx.stroke();

  // Cup body
  ctx.beginPath();
  ctx.moveTo(-108, -72);
  ctx.lineTo(108, -72);
  ctx.lineTo(86, 68);
  ctx.quadraticCurveTo(80, 108, 36, 108);
  ctx.lineTo(-36, 108);
  ctx.quadraticCurveTo(-80, 108, -86, 68);
  ctx.closePath();
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1E1B18';
  ctx.stroke();

  // Coffee surface ellipse
  ctx.beginPath();
  ctx.ellipse(0, -68, 102, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#3E2723';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1E1B18';
  ctx.stroke();

  // Cream swirl
  ctx.beginPath();
  ctx.ellipse(-18, -70, 34, 8, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#FDE68A';
  ctx.fill();

  // Friendly geometric emblem on cup
  ctx.beginPath();
  ctx.arc(-32, 8, 11, 0, Math.PI * 2);
  ctx.arc(32, 8, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#1E1B18';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 18, 28, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1E1B18';
  ctx.stroke();

  // Steam lines
  ctx.strokeStyle = '#F25C3B';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  [-44, 0, 44].forEach((x, idx) => {
    ctx.beginPath();
    ctx.moveTo(x, -124);
    ctx.bezierCurveTo(x - 16, -158, x + 16, -184, x, -214 + (idx === 1 ? -14 : 0));
    ctx.stroke();
  });

  ctx.restore();
  return {
    id: 'sample-coffee',
    name: 'Morning-Mug.png',
    width: 512,
    height: 512,
    dataUrl: c.toDataURL('image/png'),
  };
}

let cachedSamples: SampleAsset[] | null = null;

export function getSampleAssets(): SampleAsset[] {
  if (!cachedSamples) {
    cachedSamples = [drawCompassBadge(), drawPaperPlane(), drawCoffeeSticker()];
  }
  return cachedSamples;
}
