import { formatDateRange } from './date';
import type { RecapDay } from './recap';
import { pluralize } from './streak';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;

const FONT = 'Segoe UI, Helvetica Neue, Arial, sans-serif';

export type ShareCardData = {
  name: string;
  identityStatement: string;
  startDate: string;
  endDate: string;
  /** Checkmarks in the 7-day window. */
  weekCount: number;
  /** Crew checkmarks in the same window. */
  crewTotal: number;
  streakCurrent: number;
  headlineLines: [string, string];
  days: RecapDay[];
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function isNativeShareAvailable(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function shareCardText(data: ShareCardData): string {
  const receiptLine =
    data.weekCount > 0
      ? `You showed up ${data.weekCount} ${pluralize(data.weekCount, 'time')}. That's ${data.weekCount} ${pluralize(data.weekCount, 'receipt')}.`
      : "The week's still open. 0 receipts so far.";
  const crewLine =
    data.crewTotal > 0
      ? `Crew showed up ${data.crewTotal}. Certified W.`
      : 'Crew is warming up.';
  return `${receiptLine} ${crewLine} Every rep moves you forward.`;
}

function buildDayTile(day: RecapDay, index: number): string {
  const x = 128 + index * 120;
  const y = 782;
  const width = 104;
  const height = 116;
  const cx = x + width / 2;
  const cy = y + height / 2;

  let fill = 'rgba(255,255,255,0.02)';
  let stroke = 'rgba(255,255,255,0.18)';
  let dash = ' stroke-dasharray="10 10"';
  let icon = `<circle cx="${cx}" cy="${cy}" r="6" fill="rgba(255,255,255,0.3)"/>`;

  if (day.state === 'check') {
    fill = '#B7FF00';
    stroke = '#B7FF00';
    dash = '';
    icon = `<path d="M${cx - 20} ${cy + 2} l14 15 l26 -30" fill="none" stroke="#101800" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (day.state === 'grace') {
    fill = 'rgba(183,255,0,0.12)';
    stroke = 'rgba(183,255,0,0.45)';
    dash = '';
    icon = `<path d="M${cx} ${cy - 25} l22 8 v18 c0 14 -10 24 -22 29 c-12 -5 -22 -15 -22 -29 v-18 z" fill="rgba(183,255,0,0.08)" stroke="#B7FF00" stroke-width="6" stroke-linejoin="round"/>`;
  } else if (day.state === 'rest') {
    fill = 'rgba(255,255,255,0.05)';
    stroke = 'rgba(255,255,255,0.1)';
    dash = '';
    // Two subpaths with even-odd fill: a circle with a shifted circle cut out = crescent.
    icon = `<path fill-rule="evenodd" d="M${cx - 27} ${cy} a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0 Z M${cx - 11} ${cy - 3} a19 19 0 1 0 38 0 a19 19 0 1 0 -38 0 Z" fill="#A4AEA5"/>`;
  }

  return [
    `<text x="${cx}" y="756" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="#A4AEA5">${escapeXml(day.weekday)}</text>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="28" fill="${fill}" stroke="${stroke}" stroke-width="3"${dash}/>`,
    icon,
    `<text x="${cx}" y="942" text-anchor="middle" font-family="${FONT}" font-size="24" font-weight="${day.isToday ? 800 : 600}" fill="${day.isToday ? '#B7FF00' : '#A4AEA5'}">${escapeXml(day.dayNum)}</text>`,
  ].join('');
}

/** Self-contained 1080×1350 SVG (no external assets) used for PNG export and sharing. */
export function buildShareCardSvg(data: ShareCardData): string {
  const rangeLabel = formatDateRange(data.startDate, data.endDate).toUpperCase();
  const tiles = data.days.map((day, index) => buildDayTile(day, index)).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHARE_CARD_WIDTH}" height="${SHARE_CARD_HEIGHT}" viewBox="0 0 ${SHARE_CARD_WIDTH} ${SHARE_CARD_HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="0%" r="80%">
      <stop offset="0%" stop-color="#162417"/>
      <stop offset="45%" stop-color="#101A10"/>
      <stop offset="100%" stop-color="#050706" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="panel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0E1410"/>
      <stop offset="1" stop-color="#151F16"/>
    </linearGradient>
  </defs>
  <rect width="${SHARE_CARD_WIDTH}" height="${SHARE_CARD_HEIGHT}" fill="#050706"/>
  <rect width="${SHARE_CARD_WIDTH}" height="980" fill="url(#glow)"/>
  <rect x="60" y="60" width="960" height="1230" rx="72" fill="url(#panel)" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="2"/>

  <rect x="128" y="128" width="84" height="84" rx="24" fill="#B7FF00"/>
  <path d="M150 172 L170 192 L194 160" fill="none" stroke="#101800" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="236" y="170" font-family="${FONT}" font-size="38" font-weight="800" fill="#F4F7F2">Showed Up</text>
  <text x="236" y="208" font-family="${FONT}" font-size="24" fill="#A4AEA5">Every rep moves you forward.</text>
  <text x="952" y="180" text-anchor="end" font-family="${FONT}" font-size="32" font-weight="700" fill="#F4F7F2">${escapeXml(data.name)}</text>

  <text x="128" y="356" font-family="${FONT}" font-size="27" font-weight="700" letter-spacing="4" fill="#B7FF00">WEEKLY RECEIPT · ${escapeXml(rangeLabel)}</text>
  <text x="128" y="498" font-family="${FONT}" font-size="114" font-weight="800" letter-spacing="-3" fill="#F4F7F2">${escapeXml(data.headlineLines[0])}</text>
  <text x="128" y="620" font-family="${FONT}" font-size="114" font-weight="800" letter-spacing="-3" fill="#F4F7F2">${escapeXml(data.headlineLines[1])}</text>
  <text x="128" y="682" font-family="${FONT}" font-size="30" fill="#A4AEA5">${escapeXml(data.identityStatement)}</text>

  ${tiles}

  <line x1="128" y1="986" x2="952" y2="986" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="2"/>

  <text x="128" y="1070" font-family="${FONT}" font-size="64" font-weight="800" fill="#B7FF00">${data.weekCount}</text>
  <text x="128" y="1110" font-family="${FONT}" font-size="26" fill="#A4AEA5">times you showed up</text>
  <text x="440" y="1070" font-family="${FONT}" font-size="64" font-weight="800" fill="#F4F7F2">${data.streakCurrent}</text>
  <text x="440" y="1110" font-family="${FONT}" font-size="26" fill="#A4AEA5">day streak</text>
  <text x="700" y="1070" font-family="${FONT}" font-size="64" font-weight="800" fill="#F4F7F2">${data.crewTotal}</text>
  <text x="700" y="1110" font-family="${FONT}" font-size="26" fill="#A4AEA5">crew total</text>

  <text x="128" y="1228" font-family="${FONT}" font-size="30" font-weight="700" fill="#F4F7F2">Every rep moves you forward.</text>
  <text x="952" y="1228" text-anchor="end" font-family="${FONT}" font-size="26" font-weight="800" letter-spacing="2" fill="#B7FF00">TINY = FULL</text>
</svg>`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image-load-failed'));
    image.src = src;
  });
}

/** Rasterises the SVG card to a 1080×1350 PNG entirely in the browser. */
export async function renderShareCardPng(svg: string): Promise<Blob> {
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = SHARE_CARD_WIDTH;
    canvas.height = SHARE_CARD_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas-unavailable');
    context.drawImage(image, 0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('png-unavailable');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export type ShareRecapOutcome = {
  method: 'shared' | 'downloaded' | 'cancelled' | 'failed';
  message: string;
};

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: string }).name === 'AbortError'
  );
}

/**
 * Share via the Web Share API when the browser has it (with the PNG card
 * attached when files can be shared); otherwise — or if sharing fails —
 * download the card image instead.
 */
export async function shareRecapCard(data: ShareCardData): Promise<ShareRecapOutcome> {
  const svg = buildShareCardSvg(data);
  const text = shareCardText(data);
  const fileBase = `showed-up-recap-${data.endDate}`;
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { canShare?: (data?: ShareData) => boolean })
      : null;

  if (nav && typeof nav.share === 'function') {
    try {
      let file: File | null = null;
      try {
        const png = await renderShareCardPng(svg);
        file = new File([png], `${fileBase}.png`, { type: 'image/png' });
      } catch {
        file = null;
      }
      const shareData: ShareData = { title: 'Showed Up — weekly recap', text };
      if (file && (typeof nav.canShare !== 'function' || nav.canShare({ files: [file] }))) {
        shareData.files = [file];
      }
      await nav.share(shareData);
      return { method: 'shared', message: 'Shared. Certified W.' };
    } catch (error) {
      if (isAbortError(error)) {
        return { method: 'cancelled', message: 'Share canceled. The card is still here.' };
      }
      // Any other share failure falls through to a plain download.
    }
  }

  try {
    let blob: Blob;
    let extension = 'png';
    try {
      blob = await renderShareCardPng(svg);
    } catch {
      blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      extension = 'svg';
    }
    downloadBlob(blob, `${fileBase}.${extension}`);
    return {
      method: 'downloaded',
      message:
        extension === 'png'
          ? 'Recap card downloaded. Go post it.'
          : 'Recap card downloaded as SVG. Go post it.',
    };
  } catch {
    return { method: 'failed', message: "Couldn't make the card on this device. Try again." };
  }
}
