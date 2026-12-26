import * as THREE from 'three';

export function createSeatFabricTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Express bus deep navy-teal upholstery base
  ctx.fillStyle = '#183454';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven diagonals & classic Korean express bus diamond specks
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      if (((x + y) / 16) % 2 === 0) {
        ctx.fillRect(x + 2, y + 2, 5, 5);
      }
    }
  }
  ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
  for (let y = 8; y < 256; y += 32) {
    for (let x = 8; x < 256; x += 32) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
  // Fine horizontal weave lines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createCarpetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#111a2b';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.4)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  return tex;
}

export function createLaceHeadrestTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e9f0';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  for (let x = 16; x < 256; x += 24) {
    ctx.beginPath();
    ctx.arc(x, 108, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 92, 256, 4);
  // Subtle embroidered bus emblem lines
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(96, 42, 64, 5);
  ctx.fillRect(108, 54, 40, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createApronTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm cream-olive artist canvas apron
  ctx.fillStyle = '#d7d0be';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle linen grain
  ctx.fillStyle = 'rgba(100, 90, 70, 0.08)';
  for (let y = 0; y < 256; y += 3) {
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 4) {
    ctx.fillRect(x, 0, 1, 256);
  }

  // Front pocket outline
  ctx.fillStyle = '#c4bba5';
  ctx.fillRect(58, 128, 140, 92);
  ctx.strokeStyle = '#8b7e66';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 128, 140, 92);

  // Charming watercolor paint smudges!
  const smudges: [number, number, number, string][] = [
    [62, 64, 14, '#f59e0b'],
    [82, 74, 9, '#ef4444'],
    [176, 82, 13, '#10b981'],
    [152, 98, 8, '#38bdf8'],
    [98, 174, 11, '#8b5cf6'],
  ];
  for (const [sx, sy, sr, col] of smudges) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRestStopSignTexture(): {
  texture: THREE.CanvasTexture;
  update: (text: string) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastText = '';

  const update = (subText: string) => {
    if (subText === lastText) return;
    lastText = subText;
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('대관령 휴게소', 256, 74);

    ctx.fillStyle = '#fde047';
    ctx.font = '800 42px "JetBrains Mono", monospace';
    ctx.fillText(subText, 256, 138);
    texture.needsUpdate = true;
  };

  update('1800m');
  return { texture, update };
}

export function createSnowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.72)');
  grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export type FaceMood =
  | 'calm'
  | 'worried'
  | 'panic'
  | 'strain'
  | 'shock'
  | 'cry'
  | 'meditate'
  | 'clear'
  | 'fail'
  | 'blink';

export function createYeonghoFaceTexture(): {
  texture: THREE.CanvasTexture;
  update: (mood: FaceMood, flush: number) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  let lastKey = '';

  const update = (mood: FaceMood, flush: number) => {
    const fBucket = Math.round(flush * 5);
    const key = `${mood}_${fBucket}`;
    if (key === lastKey) return;
    lastKey = key;

    // Base warm skin tone shifts subtly warmer with urge
    ctx.fillStyle =
      mood === 'fail'
        ? '#d8d2cb'
        : mood === 'shock'
          ? '#fae1d0'
          : flush > 0.75
            ? '#f8b795'
            : flush > 0.45
              ? '#f8c89e'
              : '#f9d9ad';
    ctx.fillRect(0, 0, 512, 512);

    // Classic anime dark-blue forehead gloom shadow on fail/cry
    if (mood === 'fail' || mood === 'cry') {
      const gloom = ctx.createLinearGradient(0, 0, 0, 220);
      gloom.addColorStop(0, 'rgba(30, 58, 138, 0.55)');
      gloom.addColorStop(1, 'rgba(30, 58, 138, 0)');
      ctx.fillStyle = gloom;
      ctx.fillRect(0, 0, 512, 220);
    }

    // Flushed rosy cheeks
    if (flush > 0.3 && mood !== 'fail') {
      const a = Math.min(0.45, flush * 0.44);
      ctx.fillStyle = `rgba(244, 63, 94, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(156, 300, 38, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(356, 300, 38, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    if (mood === 'meditate' || mood === 'clear') {
      ctx.beginPath();
      ctx.moveTo(148, 198);
      ctx.lineTo(222, 192);
      ctx.moveTo(290, 192);
      ctx.lineTo(364, 198);
      ctx.stroke();
    } else if (mood === 'shock') {
      ctx.beginPath();
      ctx.moveTo(146, 174);
      ctx.lineTo(222, 162);
      ctx.moveTo(290, 162);
      ctx.lineTo(366, 174);
      ctx.stroke();
    } else if (mood === 'worried' || mood === 'panic' || mood === 'strain' || mood === 'cry') {
      ctx.beginPath();
      ctx.moveTo(146, 206);
      ctx.lineTo(222, 178);
      ctx.moveTo(290, 178);
      ctx.lineTo(366, 206);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(150, 196);
      ctx.lineTo(222, 194);
      ctx.moveTo(290, 194);
      ctx.lineTo(362, 196);
      ctx.stroke();
    }

    // Eyes (positioned behind physical 3D glasses rims!)
    ctx.strokeStyle = '#111827';
    ctx.fillStyle = '#111827';
    ctx.lineWidth = 13;
    if (mood === 'clear') {
      ctx.beginPath();
      ctx.arc(190, 250, 22, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(322, 250, 22, Math.PI, 0);
      ctx.stroke();
    } else if (mood === 'meditate') {
      ctx.beginPath();
      ctx.arc(190, 240, 22, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(322, 240, 22, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (mood === 'cry') {
      // Anime waterfall crying streams!
      ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.fillRect(168, 252, 42, 170);
      ctx.fillRect(302, 252, 42, 170);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(178, 252, 12, 160);
      ctx.fillRect(312, 252, 12, 160);
      // ㅠ ㅠ closed crying eyes
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(156, 240);
      ctx.lineTo(222, 240);
      ctx.moveTo(290, 240);
      ctx.lineTo(356, 240);
      ctx.stroke();
    } else if (mood === 'shock') {
      // Huge stunned white-ringed O O eyes with tiny pupils
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(190, 246, 30, 0, Math.PI * 2);
      ctx.arc(322, 246, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(190, 246, 7, 0, Math.PI * 2);
      ctx.arc(322, 246, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'fail' || mood === 'blink') {
      ctx.beginPath();
      ctx.moveTo(168, 248);
      ctx.lineTo(212, 248);
      ctx.moveTo(300, 248);
      ctx.lineTo(344, 248);
      ctx.stroke();
    } else if (mood === 'strain') {
      ctx.font = '900 58px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('>', 190, 250);
      ctx.fillText('<', 322, 250);
    } else {
      const r = mood === 'panic' ? 11 : 15;
      ctx.beginPath();
      ctx.arc(190, 248, r, 0, Math.PI * 2);
      ctx.arc(322, 248, r, 0, Math.PI * 2);
      ctx.fill();
      // Catchlight twinkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(195, 243, 4.5, 0, Math.PI * 2);
      ctx.arc(327, 243, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle nose curve
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 286, 12, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Mouth
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 11;
    if (mood === 'clear') {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(256, 336, 42, 0, Math.PI);
      ctx.fill();
    } else if (mood === 'shock') {
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.ellipse(256, 356, 36, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'cry') {
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.arc(256, 374, 38, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'meditate') {
      ctx.beginPath();
      ctx.arc(256, 330, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (mood === 'strain' || mood === 'panic') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(204, 330, 104, 36, 16);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(208, 348);
      ctx.lineTo(304, 348);
      ctx.stroke();
    } else if (mood === 'worried' || mood === 'fail') {
      ctx.beginPath();
      ctx.arc(256, 366, 32, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(222, 340);
      ctx.lineTo(290, 340);
      ctx.stroke();
    }

    texture.needsUpdate = true;
  };

  update('calm', 0);
  return { texture, update };
}

export function createBusLedTexture(): {
  texture: THREE.CanvasTexture;
  update: (text: string, color: string) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastKey = '';

  const update = (text: string, color: string) => {
    const key = `${text}_${color}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, 512, 96);

    // Subtle LED matrix grid dots
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 4; y < 96; y += 8) {
      for (let x = 4; x < 512; x += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 90);

    ctx.fillStyle = color;
    ctx.font = '800 40px "JetBrains Mono", "Noto Sans KR", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 50, 480);
    texture.needsUpdate = true;
  };

  update('대관령 · 00:00', '#fbbf24');
  return { texture, update };
}

export function createWcSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#ecfdf5';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WC  →', 256, 76);
  ctx.fillStyle = '#d1fae5';
  ctx.font = '700 40px "Noto Sans KR", sans-serif';
  ctx.fillText('화장실 즉시 입장', 256, 142);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPuddleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Organic comic puddle silhouette
  ctx.save();
  ctx.translate(256, 256);
  ctx.beginPath();
  const pts = 28;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const wobble = 1 + Math.sin(a * 3) * 0.12 + Math.cos(a * 5 + 0.8) * 0.08;
    const r = 185 * wobble;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(-20, -20, 15, 0, 0, 220);
  grad.addColorStop(0, 'rgba(250, 204, 21, 0.92)');
  grad.addColorStop(0.7, 'rgba(234, 179, 8, 0.86)');
  grad.addColorStop(0.95, 'rgba(202, 138, 4, 0.72)');
  grad.addColorStop(1, 'rgba(202, 138, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Cartoon glossy highlight arcs
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-40, -35, 78, Math.PI * 1.1, Math.PI * 1.55);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(38, 44, 52, Math.PI * 0.1, Math.PI * 0.45);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGloomLinesTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  const lines = [18, 44, 68, 96, 128, 160, 188, 212, 238];
  for (const x of lines) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(30, 64, 175, 0.9)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.5)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 6, 190 + (x % 40));
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDropletGaugeTexture(): {
  texture: THREE.CanvasTexture;
  update: (fillPct: number) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastBucket = -1;

  const update = (fillPct: number) => {
    const b = Math.round(fillPct / 5);
    if (b === lastBucket) return;
    lastBucket = b;
    const pct = Math.max(0, Math.min(100, fillPct));

    ctx.clearRect(0, 0, 160, 180);

    // Droplet clip path
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(80, 14);
    ctx.bezierCurveTo(135, 86, 142, 128, 80, 162);
    ctx.bezierCurveTo(18, 128, 25, 86, 80, 14);
    ctx.closePath();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();

    ctx.save();
    ctx.clip();
    const fillY = 162 - (pct / 100) * 148;
    ctx.fillStyle = pct >= 85 ? '#f43f5e' : '#facc15';
    ctx.fillRect(0, fillY, 160, 180);
    ctx.restore();

    ctx.strokeStyle = pct >= 85 ? '#fecdd3' : '#fef08a';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 30px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 80, 114);
    texture.needsUpdate = true;
  };

  update(75);
  return { texture, update };
}

export function createSpeechBubbleTexture(): {
  texture: THREE.CanvasTexture;
  update: (text: string) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastText = '';

  const update = (text: string) => {
    if (text === lastText) return;
    lastText = text;
    ctx.clearRect(0, 0, 640, 140);
    if (!text) {
      texture.needsUpdate = true;
      return;
    }

    ctx.font = '700 28px "Noto Sans KR", sans-serif';
    const measured = Math.min(580, ctx.measureText(text).width + 52);
    const bw = Math.max(200, measured);
    const bx = (640 - bw) / 2;
    const by = 14;
    const bh = 86;

    // White bubble card
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 22);
    ctx.fill();
    ctx.stroke();

    // Pointer tail
    ctx.beginPath();
    ctx.moveTo(304, by + bh - 2);
    ctx.lineTo(336, by + bh - 2);
    ctx.lineTo(320, by + bh + 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 320, by + bh / 2 + 1, bw - 30);

    texture.needsUpdate = true;
  };

  return { texture, update };
}

export function createFloatingLabelTexture(text: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 80);
  ctx.font = '900 36px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(11, 19, 34, 0.92)';
  ctx.lineWidth = 9;
  ctx.strokeText(text, 128, 40, 240);
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 40, 240);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
