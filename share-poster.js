(() => {
  'use strict';

  /**
   * Renders 1080x1920 high-DPI share posters (Today Check-in / 15-Week Heatmap)
   * with a real scannable QR code bundled locally for 100% offline use.
   */
  const W = 1080;
  const H = 1920;

  let cachedIcon = null;
  let cachedQR = null;
  let cachedCustomQRKey = '';
  let cachedCustomQR = null;

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function ensureAssets(customQRDataUrl) {
    if (!cachedIcon) cachedIcon = await loadImage('icons/icon-192.png');
    if (!cachedQR) cachedQR = await loadImage('icons/app-qr.png');
    if (customQRDataUrl && customQRDataUrl !== cachedCustomQRKey) {
      cachedCustomQRKey = customQRDataUrl;
      cachedCustomQR = await loadImage(customQRDataUrl);
    } else if (!customQRDataUrl) {
      cachedCustomQRKey = '';
      cachedCustomQR = null;
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#FF6B4A').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const chars = Array.from(text);
    const lines = [];
    let current = '';
    for (const ch of chars) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
    lines.forEach((line, idx) => ctx.fillText(line, x, y + idx * lineHeight));
    return y + lines.length * lineHeight;
  }

  function styleTokens(style, accentHex) {
    if (style === 'coral') {
      return {
        bgTop: '#331A2D',
        bgMid: '#241838',
        bgBot: '#15192B',
        glow: '#FF6B4A',
        cardBg: 'rgba(255,255,255,0.09)',
        cardBorder: 'rgba(255,255,255,0.14)',
        text: '#FFFFFF',
        muted: 'rgba(255,255,255,0.72)',
        subtle: 'rgba(255,255,255,0.48)',
        track: 'rgba(255,255,255,0.14)',
        accent: accentHex
      };
    }
    if (style === 'pure') {
      return {
        bgTop: '#F8F9FD',
        bgMid: '#F1F3F9',
        bgBot: '#EAEFF8',
        glow: accentHex,
        cardBg: '#FFFFFF',
        cardBorder: 'rgba(17,24,39,0.08)',
        text: '#111827',
        muted: '#4B5563',
        subtle: '#9CA3AF',
        track: 'rgba(17,24,39,0.08)',
        accent: accentHex
      };
    }
    if (style === 'aurora') {
      return {
        bgTop: '#1A1438',
        bgMid: '#182449',
        bgBot: '#0B2E36',
        glow: '#A78BFA',
        cardBg: 'rgba(255,255,255,0.08)',
        cardBorder: 'rgba(196,181,253,0.22)',
        text: '#FFFFFF',
        muted: 'rgba(226,232,240,0.78)',
        subtle: 'rgba(148,163,184,0.72)',
        track: 'rgba(255,255,255,0.14)',
        accent: '#A78BFA'
      };
    }
    if (style === 'obsidian') {
      return {
        bgTop: '#0E0F12',
        bgMid: '#0A0B0D',
        bgBot: '#050608',
        glow: '#F59E0B',
        cardBg: 'rgba(255,255,255,0.045)',
        cardBorder: 'rgba(245,158,11,0.22)',
        text: '#FAFAF9',
        muted: 'rgba(214,211,209,0.72)',
        subtle: 'rgba(168,162,158,0.62)',
        track: 'rgba(255,255,255,0.11)',
        accent: '#F59E0B'
      };
    }
    // midnight default
    return {
      bgTop: '#11162B',
      bgMid: '#121E33',
      bgBot: '#0B1722',
      glow: accentHex,
      cardBg: 'rgba(255,255,255,0.07)',
      cardBorder: 'rgba(255,255,255,0.12)',
      text: '#F9FAFB',
      muted: 'rgba(229,231,235,0.74)',
      subtle: 'rgba(156,163,175,0.7)',
      track: 'rgba(255,255,255,0.12)',
      accent: accentHex
    };
  }

  async function renderPosterCanvas(canvas, payload) {
    await ensureAssets(payload.customQRDataUrl || '');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const tk = styleTokens(payload.style || 'midnight', payload.accentHex || '#FF6B4A');
    const accent2 = payload.style === 'obsidian' ? '#FCD34D' : payload.style === 'aurora' ? '#2DD4BF' : (payload.accentHex2 || '#FFB347');
    const zh = payload.lang === 'zh';

    // 1. Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bgGrad.addColorStop(0, tk.bgTop);
    bgGrad.addColorStop(0.55, tk.bgMid);
    bgGrad.addColorStop(1, tk.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Soft ambient radial glow
    const rad = ctx.createRadialGradient(W * 0.5, 420, 40, W * 0.5, 420, 560);
    rad.addColorStop(0, hexToRgba(tk.glow, payload.style === 'pure' ? 0.13 : 0.25));
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    const fontStack = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Helvetica Neue", sans-serif';

    // 2. Top Brand Header
    const padX = 76;
    if (cachedIcon) {
      ctx.save();
      roundRectPath(ctx, padX, 92, 76, 76, 18);
      ctx.clip();
      ctx.drawImage(cachedIcon, padX, 92, 76, 76);
      ctx.restore();
    }

    ctx.fillStyle = tk.text;
    ctx.font = `700 36px ${fontStack}`;
    ctx.fillText(payload.appDisplayName || (zh ? '日律 · DayPulse' : 'DayPulse'), padX + 96, 126);

    ctx.fillStyle = tk.muted;
    ctx.font = `500 24px ${fontStack}`;
    const byline = payload.userName
      ? `${payload.userName} · ${payload.dateLabel}`
      : payload.dateLabel;
    ctx.fillText(byline, padX + 96, 162);

    // Top right pill tag
    const pillText = payload.template === 'heatmap'
      ? (zh ? '15 周成就报告' : '15-WEEK REPORT')
      : (zh ? '每日打卡日志' : 'DAILY RHYTHM');
    ctx.font = `700 22px ${fontStack}`;
    const pw = ctx.measureText(pillText).width + 44;
    roundRectPath(ctx, W - padX - pw, 106, pw, 48, 24);
    ctx.fillStyle = hexToRgba(tk.accent, payload.style === 'pure' ? 0.13 : 0.22);
    ctx.fill();
    ctx.fillStyle = tk.accent;
    ctx.fillText(pillText, W - padX - pw + 22, 138);

    // 3. Body Content by Template
    if (payload.template === 'heatmap') {
      drawHeatmapTemplate(ctx, payload, tk, accent2, fontStack, padX, zh);
    } else {
      drawTodayTemplate(ctx, payload, tk, accent2, fontStack, padX, zh);
    }

    // 4. Daily Quote Card
    const quoteY = 1420;
    roundRectPath(ctx, padX, quoteY, W - padX * 2, 142, 28);
    ctx.fillStyle = tk.cardBg;
    ctx.fill();
    ctx.strokeStyle = tk.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = tk.accent;
    ctx.font = `800 44px ${fontStack}`;
    ctx.fillText('“', padX + 30, quoteY + 58);

    ctx.fillStyle = tk.text;
    ctx.font = `500 27px ${fontStack}`;
    drawWrappedText(ctx, payload.quote || '', padX + 70, quoteY + 62, W - padX * 2 - 108, 40, 2);

    // 5. Footer Promo / Pro White-label or Watermark-free Signature
    const footY = 1604;
    if (payload.hideWatermark) {
      const sigText = (payload.customFooterTitle || '').trim();
      const subText = (payload.customFooterSubtitle || '').trim();
      if (sigText || subText) {
        ctx.textAlign = 'center';
        if (sigText) {
          ctx.fillStyle = tk.text;
          ctx.font = `700 30px ${fontStack}`;
          ctx.fillText(sigText.slice(0, 32), W / 2, footY + 96);
        }
        if (subText) {
          ctx.fillStyle = tk.muted;
          ctx.font = `500 22px ${fontStack}`;
          ctx.fillText(subText.slice(0, 48), W / 2, footY + 142);
        }
        ctx.textAlign = 'left';
      }
      return;
    }

    roundRectPath(ctx, padX, footY, W - padX * 2, 224, 34);
    ctx.fillStyle = tk.cardBg;
    ctx.fill();
    ctx.strokeStyle = tk.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // QR Code card on right (Pro can supply custom community/brand QR)
    const qrBox = 168;
    const qrX = W - padX - qrBox - 28;
    const qrY = footY + (224 - qrBox) / 2;
    roundRectPath(ctx, qrX, qrY, qrBox, qrBox, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    const activeQR = cachedCustomQR || cachedQR;
    if (activeQR) {
      ctx.drawImage(activeQR, qrX + 8, qrY + 8, qrBox - 16, qrBox - 16);
    }

    // Left promo / custom white-label copy
    const fTitle = (payload.customFooterTitle || '').trim() || (zh ? '扫码开启你的每日好节奏' : 'Scan to Start Your Daily Pulse');
    const fSub = (payload.customFooterSubtitle || '').trim() || (zh ? '习惯打卡 · 番茄专注 · 15 周热力图' : 'Habits · Pomodoro Focus · Heatmaps');
    const fTag = (payload.customFooterTag || '').trim() || (zh ? '免费免登录 · iPhone 可添加到桌面离线用' : 'Free · Private · Install to Home Screen');

    ctx.fillStyle = tk.text;
    ctx.font = `800 34px ${fontStack}`;
    ctx.fillText(fTitle.slice(0, 22), padX + 34, footY + 78);

    ctx.fillStyle = tk.muted;
    ctx.font = `500 24px ${fontStack}`;
    ctx.fillText(fSub.slice(0, 32), padX + 34, footY + 124);

    ctx.fillStyle = tk.accent;
    ctx.font = `600 22px ${fontStack}`;
    ctx.fillText(fTag.slice(0, 34), padX + 34, footY + 172);
  }

  function drawTodayTemplate(ctx, payload, tk, accent2, fontStack, padX, zh) {
    // Hero Ring Card
    const cardY = 224;
    const cardH = 420;
    roundRectPath(ctx, padX, cardY, W - padX * 2, cardH, 38);
    ctx.fillStyle = tk.cardBg;
    ctx.fill();
    ctx.strokeStyle = tk.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    const cx = padX + 206;
    const cy = cardY + cardH / 2;
    const r = 132;

    // Ring Track
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = tk.track;
    ctx.lineWidth = 26;
    ctx.stroke();

    // Ring Progress
    const ratio = Math.min(1, Math.max(0, payload.todayRatio || 0));
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, tk.accent);
    grad.addColorStop(1, accent2);
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center % text
    ctx.textAlign = 'center';
    ctx.fillStyle = tk.text;
    ctx.font = `800 66px ${fontStack}`;
    ctx.fillText(`${Math.round(ratio * 100)}%`, cx, cy + 12);
    ctx.fillStyle = tk.muted;
    ctx.font = `600 28px ${fontStack}`;
    ctx.fillText(`${payload.todayCompleted} / ${payload.todayScheduled}`, cx, cy + 56);
    ctx.textAlign = 'left';

    // Right Hero Stats
    const rx = padX + 394;
    ctx.fillStyle = tk.text;
    ctx.font = `800 44px ${fontStack}`;
    const headline = ratio >= 1
      ? (zh ? '今日全部达成！' : 'Perfect Day!')
      : ratio >= 0.5
        ? (zh ? '保持稳步推进' : 'Great Momentum')
        : (zh ? '开启今日节律' : 'Daily Rhythm');
    ctx.fillText(headline, rx, cardY + 132);

    const drawStatRow = (label, val, y, color) => {
      roundRectPath(ctx, rx, y, 470, 74, 20);
      ctx.fillStyle = hexToRgba(color, payload.style === 'pure' ? 0.10 : 0.18);
      ctx.fill();
      ctx.fillStyle = tk.muted;
      ctx.font = `600 24px ${fontStack}`;
      ctx.fillText(label, rx + 24, y + 46);
      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = `800 30px ${fontStack}`;
      ctx.fillText(val, rx + 446, y + 48);
      ctx.textAlign = 'left';
    };

    drawStatRow(
      zh ? '今日专注时长' : 'Focus Today',
      zh ? `${payload.todayFocusMinutes} 分钟` : `${payload.todayFocusMinutes} min`,
      cardY + 178,
      tk.accent
    );
    drawStatRow(
      zh ? '当前最佳连击' : 'Active Streak',
      zh ? `连续 ${payload.bestCurrentStreak} 天` : `${payload.bestCurrentStreak} days`,
      cardY + 276,
      '#F59E0B'
    );

    // Habit Checklist Showcase Card
    const listY = 682;
    const listH = 696;
    roundRectPath(ctx, padX, listY, W - padX * 2, listH, 38);
    ctx.fillStyle = tk.cardBg;
    ctx.fill();
    ctx.strokeStyle = tk.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = tk.muted;
    ctx.font = `700 26px ${fontStack}`;
    ctx.fillText(zh ? '今日习惯清单' : "TODAY'S HABITS", padX + 40, listY + 62);

    const items = (payload.habits || []).slice(0, 5);
    if (items.length === 0) {
      ctx.fillStyle = tk.subtle;
      ctx.font = `600 30px ${fontStack}`;
      ctx.fillText(zh ? '添加你的第一个习惯开始打卡' : 'Add habits to start tracking', padX + 40, listY + 160);
    } else {
      items.forEach((h, idx) => {
        const iy = listY + 102 + idx * 114;
        const iw = W - padX * 2 - 80;
        roundRectPath(ctx, padX + 40, iy, iw, 96, 24);
        ctx.fillStyle = payload.style === 'pure' ? '#F6F7FB' : 'rgba(255,255,255,0.06)';
        ctx.fill();

        // Color dot badge
        roundRectPath(ctx, padX + 62, iy + 22, 52, 52, 16);
        ctx.fillStyle = hexToRgba(h.colorHex, 0.22);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(padX + 88, iy + 48, 12, 0, Math.PI * 2);
        ctx.fillStyle = h.colorHex;
        ctx.fill();

        // Title & progress
        ctx.fillStyle = tk.text;
        ctx.font = `700 30px ${fontStack}`;
        ctx.fillText(h.title.slice(0, 16), padX + 134, iy + 44);

        ctx.fillStyle = tk.muted;
        ctx.font = `500 22px ${fontStack}`;
        ctx.fillText(h.progressLabel, padX + 134, iy + 78);

        // Right status pill
        const badgeText = h.completed
          ? (zh ? '✓ 已完成' : '✓ Done')
          : (h.streak > 0 ? `${h.streak}d` : '···');
        ctx.font = `700 24px ${fontStack}`;
        const bw = ctx.measureText(badgeText).width + 36;
        roundRectPath(ctx, padX + 40 + iw - bw - 20, iy + 24, bw, 48, 24);
        ctx.fillStyle = h.completed ? h.colorHex : tk.track;
        ctx.fill();
        ctx.fillStyle = h.completed ? '#FFFFFF' : tk.muted;
        ctx.fillText(badgeText, padX + 40 + iw - bw - 2, iy + 56);
      });
    }
  }

  function drawHeatmapTemplate(ctx, payload, tk, accent2, fontStack, padX, zh) {
    // 2x2 KPI Grid
    const gap = 24;
    const tileW = (W - padX * 2 - gap) / 2;
    const tileH = 196;
    const startY = 224;
    const kpis = [
      { title: zh ? '本周完成率' : '7-Day Rate', val: `${payload.weeklyRatePct}%`, color: tk.accent },
      { title: zh ? '历史最佳连击' : 'Best Streak', val: zh ? `${payload.bestLongestStreak} 天` : `${payload.bestLongestStreak}d`, color: '#F59E0B' },
      { title: zh ? '本周专注时长' : 'Weekly Focus', val: payload.weeklyFocusFormatted, color: '#818CF8' },
      { title: zh ? '累计完成打卡' : 'Total Check-ins', val: `${payload.totalCheckins}`, color: '#10B981' }
    ];

    kpis.forEach((k, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = padX + col * (tileW + gap);
      const y = startY + row * (tileH + gap);
      roundRectPath(ctx, x, y, tileW, tileH, 32);
      ctx.fillStyle = tk.cardBg;
      ctx.fill();
      ctx.strokeStyle = tk.cardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 42, y + 48, 12, 0, Math.PI * 2);
      ctx.fillStyle = k.color;
      ctx.fill();

      ctx.fillStyle = tk.muted;
      ctx.font = `600 25px ${fontStack}`;
      ctx.fillText(k.title, x + 68, y + 57);

      ctx.fillStyle = tk.text;
      ctx.font = `800 58px ${fontStack}`;
      ctx.fillText(k.val, x + 32, y + 146);
    });

    // 15-Week Heatmap Hero Card
    const hmY = 678;
    const hmH = 700;
    roundRectPath(ctx, padX, hmY, W - padX * 2, hmH, 38);
    ctx.fillStyle = tk.cardBg;
    ctx.fill();
    ctx.strokeStyle = tk.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = tk.text;
    ctx.font = `800 34px ${fontStack}`;
    ctx.fillText(zh ? '近 15 周习惯活动热力图' : '15-Week Activity Heatmap', padX + 42, hmY + 72);

    ctx.fillStyle = tk.muted;
    ctx.font = `500 24px ${fontStack}`;
    ctx.fillText(zh ? '每一格都是专注与自律的印记' : 'Every square marks a day of consistency', padX + 42, hmY + 114);

    // Draw 15 cols x 7 rows heatmap cells
    const cells = payload.heatmapCells || [];
    const cols = 15, rows = 7;
    const cellGap = 10;
    const availW = W - padX * 2 - 84;
    const cellSize = Math.floor((availW - cellGap * (cols - 1)) / cols);
    const gridW = cols * cellSize + (cols - 1) * cellGap;
    const gx0 = padX + (W - padX * 2 - gridW) / 2;
    const gy0 = hmY + 168;

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const idx = c * 7 + r;
        const cell = cells[idx];
        const x = gx0 + c * (cellSize + cellGap);
        const y = gy0 + r * (cellSize + cellGap);
        let fill = tk.track;
        if (cell && !cell.isFuture && cell.intensity > 0.001) {
          const a = cell.intensity < 0.35 ? 0.32 : cell.intensity < 0.7 ? 0.58 : cell.intensity < 0.99 ? 0.82 : 1.0;
          fill = hexToRgba(tk.accent, a);
        } else if (cell && cell.isFuture) {
          fill = hexToRgba('#808080', 0.08);
        }
        roundRectPath(ctx, x, y, cellSize, cellSize, 10);
        ctx.fillStyle = fill;
        ctx.fill();
      }
    }

    // Legend below heatmap
    const legY = gy0 + rows * (cellSize + cellGap) + 34;
    ctx.fillStyle = tk.subtle;
    ctx.font = `600 22px ${fontStack}`;
    ctx.fillText(zh ? '坚持强度' : 'Intensity', gx0, legY + 20);

    const levels = [0, 0.32, 0.58, 0.82, 1.0];
    const startLegX = gx0 + gridW - levels.length * 34 - 50;
    ctx.fillText(zh ? '少' : 'Less', startLegX - 48, legY + 20);
    levels.forEach((lv, i) => {
      roundRectPath(ctx, startLegX + i * 34, legY, 24, 24, 6);
      ctx.fillStyle = lv === 0 ? tk.track : hexToRgba(tk.accent, lv);
      ctx.fill();
    });
    ctx.fillStyle = tk.subtle;
    ctx.fillText(zh ? '多' : 'More', startLegX + levels.length * 34 + 10, legY + 20);
  }

  window.DayPulsePoster = {
    render: renderPosterCanvas
  };
})();
