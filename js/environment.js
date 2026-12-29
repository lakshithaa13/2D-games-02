/**
 * Desert environment visuals for Canvas 2D:
 * - DesertBackground: sunset sky, glowing sun, drifting clouds, distant pyramids,
 *   layered sand dunes (parallax-ready), and floating dust motes.
 * - SandstonePlatform: textured sandstone ledge with cracks, bevel, and shadow.
 * - AncientTemple: stepped ruin with columns, lintel, pediment, and doorway.
 */

export class DesertBackground {
  constructor(width = 900, height = 600) {
    this.width = width;
    this.height = height;
    this.clouds = [
      { x: 120, y: 92, w: 150, h: 24, speed: 12, alpha: 0.42 },
      { x: 520, y: 128, w: 200, h: 28, speed: 9, alpha: 0.34 },
      { x: 780, y: 74, w: 120, h: 20, speed: 15, alpha: 0.36 },
    ];
    this.dust = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.2,
      vx: 14 + Math.random() * 28,
      vy: (Math.random() - 0.5) * 6,
      alpha: 0.14 + Math.random() * 0.28,
    }));
  }

  update(dt) {
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.w > this.width) {
        c.x = -c.w;
      }
    }

    for (const d of this.dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x > this.width + 6) d.x = -6;
      if (d.y < 0) d.y = this.height;
      if (d.y > this.height) d.y = 0;
    }
  }

  /**
   * Draw the full desert sky and parallax dunes.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cameraX Optional camera horizontal offset for subtle parallax
   */
  draw(ctx, cameraX = 0) {
    const w = this.width;
    const h = this.height;

    // 1. Sunset sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    sky.addColorStop(0, '#c85a32');
    sky.addColorStop(0.32, '#f08a42');
    sky.addColorStop(0.68, '#ffbe6b');
    sky.addColorStop(1, '#ffe4a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Glowing sun
    const sunX = w * 0.68 - cameraX * 0.04;
    const sunY = h * 0.26;
    const sunHalo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 150);
    sunHalo.addColorStop(0, 'rgba(255, 249, 214, 0.98)');
    sunHalo.addColorStop(0.32, 'rgba(255, 222, 117, 0.65)');
    sunHalo.addColorStop(1, 'rgba(255, 168, 66, 0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();

    // 3. Drifting clouds
    for (const c of this.clouds) {
      ctx.fillStyle = `rgba(255, 241, 210, ${c.alpha})`;
      ctx.beginPath();
      ctx.roundRect(c.x - cameraX * 0.08, c.y, c.w, c.h, c.h / 2);
      ctx.fill();
    }

    // 4. Distant pyramids (silhouettes)
    this._drawPyramid(ctx, 180 - cameraX * 0.1, h * 0.66, 170, 112, '#d18248', '#b56834');
    this._drawPyramid(ctx, 315 - cameraX * 0.1, h * 0.67, 110, 74, '#dc8f52', '#be723b');

    // 5. Layered sand dunes (far, mid, near)
    this._drawDuneLayer(ctx, h * 0.66, 26, 0.0042, 0.8, cameraX * 0.14, '#e39a54');
    this._drawDuneLayer(ctx, h * 0.74, 32, 0.0052, 2.1, cameraX * 0.25, '#cf7d3a');
    this._drawDuneLayer(ctx, h * 0.83, 24, 0.0065, 3.6, cameraX * 0.38, '#a95826');

    // 6. Floating desert dust motes
    for (const d of this.dust) {
      ctx.fillStyle = `rgba(255, 236, 189, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawPyramid(ctx, cx, baseY, baseW, height, lightColor, shadowColor) {
    const half = baseW / 2;
    // Lit face
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - height);
    ctx.lineTo(cx - half, baseY);
    ctx.lineTo(cx + half * 0.18, baseY);
    ctx.closePath();
    ctx.fill();

    // Shaded face
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - height);
    ctx.lineTo(cx + half * 0.18, baseY);
    ctx.lineTo(cx + half, baseY);
    ctx.closePath();
    ctx.fill();
  }

  _drawDuneLayer(ctx, baseY, amp, freq, phase, offsetX, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width; x += 18) {
      const y = baseY + Math.sin((x + offsetX) * freq + phase) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Draw a textured sandstone platform matching an AABB { x, y, w, h }.
 */
export function drawSandstonePlatform(ctx, { x, y, w, h }) {
  ctx.save();

  // Drop shadow underneath
  ctx.fillStyle = 'rgba(42, 18, 8, 0.28)';
  ctx.fillRect(x + 4, y + 6, w, h);

  // Main sandstone body
  const body = ctx.createLinearGradient(0, y, 0, y + h);
  body.addColorStop(0, '#e3a85c');
  body.addColorStop(0.55, '#c9823f');
  body.addColorStop(1, '#9c5a29');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();

  // Sunlit top cap
  ctx.fillStyle = '#f5ca82';
  ctx.beginPath();
  ctx.roundRect(x, y, w, Math.min(8, h * 0.35), [6, 6, 2, 2]);
  ctx.fill();

  // Stone block mortar lines
  ctx.strokeStyle = 'rgba(92, 46, 18, 0.38)';
  ctx.lineWidth = 1.5;
  const blockW = 42;
  for (let bx = x + blockW; bx < x + w - 8; bx += blockW) {
    ctx.beginPath();
    ctx.moveTo(bx, y + 6);
    ctx.lineTo(bx, y + h - 2);
    ctx.stroke();
  }
  if (h >= 28) {
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h * 0.55);
    ctx.lineTo(x + w - 4, y + h * 0.55);
    ctx.stroke();
  }

  // Outer carved border
  ctx.strokeStyle = '#6f3a18';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw an ancient desert temple structure resting on groundY.
 */
export function drawAncientTemple(ctx, { x, groundY, width = 220, height = 165 } = {}) {
  const left = x - width / 2;
  const baseH = 22;
  const roofH = 26;
  const bodyTop = groundY - height + roofH;
  const bodyH = height - baseH - roofH;

  ctx.save();

  // Back wall
  ctx.fillStyle = '#9c5b30';
  ctx.fillRect(left + 12, bodyTop, width - 24, bodyH);

  // Dark arched doorway in center
  const doorW = Math.min(54, width * 0.25);
  const doorH = Math.min(72, bodyH * 0.68);
  const doorX = x - doorW / 2;
  const doorY = groundY - baseH - doorH;
  ctx.fillStyle = '#2d140a';
  ctx.beginPath();
  ctx.moveTo(doorX, doorY + doorH);
  ctx.lineTo(doorX, doorY + doorW * 0.45);
  ctx.quadraticCurveTo(x, doorY - 6, doorX + doorW, doorY + doorW * 0.45);
  ctx.lineTo(doorX + doorW, doorY + doorH);
  ctx.closePath();
  ctx.fill();

  // Fluted sandstone columns
  const columnCount = 4;
  const colW = 20;
  const spacing = (width - 40 - colW) / (columnCount - 1);
  for (let i = 0; i < columnCount; i++) {
    const cx = left + 20 + i * spacing;
    // Skip middle columns overlap if narrow
    ctx.fillStyle = '#d99c57';
    ctx.fillRect(cx, bodyTop + 6, colW, bodyH - 6);
    ctx.fillStyle = '#b87638';
    ctx.fillRect(cx + colW * 0.62, bodyTop + 6, colW * 0.38, bodyH - 6);

    // Capital & base
    ctx.fillStyle = '#f0c27d';
    ctx.fillRect(cx - 4, bodyTop, colW + 8, 8);
    ctx.fillRect(cx - 3, groundY - baseH - 7, colW + 6, 7);
  }

  // Carved lintel / entablature
  ctx.fillStyle = '#e5aa62';
  ctx.fillRect(left + 2, bodyTop - 16, width - 4, 16);
  ctx.fillStyle = '#b46f33';
  ctx.fillRect(left + 2, bodyTop - 5, width - 4, 5);

  // Triangular pediment
  ctx.fillStyle = '#c9823f';
  ctx.beginPath();
  ctx.moveTo(left - 8, bodyTop - 16);
  ctx.lineTo(x, groundY - height);
  ctx.lineTo(left + width + 8, bodyTop - 16);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#6f3a18';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stepped foundation
  ctx.fillStyle = '#b97437';
  ctx.fillRect(left - 10, groundY - baseH, width + 20, baseH * 0.52);
  ctx.fillStyle = '#8f5226';
  ctx.fillRect(left - 20, groundY - baseH * 0.48, width + 40, baseH * 0.48);

  ctx.restore();
}
