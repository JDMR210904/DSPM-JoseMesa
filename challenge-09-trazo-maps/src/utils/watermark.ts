// ── d. Dibuja la marca de agua con la ubicación sobre la foto ──
export function marcaDeAgua(dataUrl: string, lineas: string[], maxLado = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, maxLado / Math.max(img.width, img.height));
      const w = Math.round(img.width * escala);
      const h = Math.round(img.height * escala);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return reject(new Error('Canvas no disponible'));
      ctx.drawImage(img, 0, 0, w, h);

      const base = Math.max(14, Math.round(w / 38));
      const pad = Math.round(base * 0.9);
      const alto = pad * 2 + base * 1.35 * lineas.length;

      // Franja inferior semitransparente
      const g = ctx.createLinearGradient(0, h - alto * 1.4, 0, h);
      g.addColorStop(0, 'rgba(11,18,32,0)');
      g.addColorStop(0.35, 'rgba(11,18,32,0.72)');
      g.addColorStop(1, 'rgba(11,18,32,0.88)');
      ctx.fillStyle = g;
      ctx.fillRect(0, h - alto * 1.4, w, alto * 1.4);

      // Pin de ubicación
      const px = pad + base * 0.5;
      const py = h - alto + pad + base * 0.45;
      ctx.fillStyle = '#2DD4BF';
      ctx.beginPath();
      ctx.arc(px, py, base * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B1220';
      ctx.beginPath();
      ctx.arc(px, py, base * 0.16, 0, Math.PI * 2);
      ctx.fill();

      lineas.forEach((t, i) => {
        ctx.font = `${i === 0 ? 700 : 500} ${i === 0 ? base * 1.05 : base * 0.82}px Inter, Arial, sans-serif`;
        ctx.fillStyle = i === 0 ? '#FFFFFF' : 'rgba(230,237,247,0.88)';
        ctx.textBaseline = 'middle';
        ctx.fillText(t, pad + base * 1.3, h - alto + pad + base * 0.45 + i * base * 1.35, w - pad * 2 - base * 1.3);
      });

      // Sello de la app
      ctx.font = `800 ${base * 0.7}px Sora, Arial, sans-serif`;
      ctx.fillStyle = 'rgba(45,212,191,0.95)';
      ctx.textAlign = 'right';
      ctx.fillText('TRAZO', w - pad, pad + base * 0.5);

      resolve(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => reject(new Error('No se pudo leer la foto'));
    img.src = dataUrl;
  });
}
