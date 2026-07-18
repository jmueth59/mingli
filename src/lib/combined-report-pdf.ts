import { jsPDF } from 'jspdf';

export interface CombinedReportPdfSection {
  title: string;
  body: string;
}

export interface CombinedReportPdfInput {
  lang: 'zh' | 'zh-TW' | 'en';
  title: string;
  subtitle: string;
  brand: string;
  subject: string;
  footer: string;
  disclaimer: string;
  details: Array<{ label: string; value: string }>;
  sections: CombinedReportPdfSection[];
  filename: string;
}

const PAGE_WIDTH = 1240;
const PAGE_HEIGHT = 1754;
const PAGE_LEFT = 96;
const PAGE_RIGHT = 96;
const CONTENT_TOP = 140;
const CONTENT_BOTTOM = 1600;

function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  context.fillStyle = '#f7f4ed';
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.textBaseline = 'top';
  return { canvas, context };
}

function serifFont(lang: CombinedReportPdfInput['lang']) {
  return lang === 'en'
    ? 'Georgia, "Times New Roman", serif'
    : '"Songti SC", "STSong", "Noto Serif CJK SC", serif';
}

function sansFont(lang: CombinedReportPdfInput['lang']) {
  return lang === 'en'
    ? 'Arial, Helvetica, sans-serif'
    : '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
}

function setFont(
  context: CanvasRenderingContext2D,
  size: number,
  family: string,
  weight: 400 | 500 | 600 | 700 = 400,
) {
  context.font = `${weight} ${size}px ${family}`;
}

function splitOversizedToken(context: CanvasRenderingContext2D, token: string, maxWidth: number) {
  const parts: string[] = [];
  let current = '';
  for (const character of Array.from(token)) {
    const next = current + character;
    if (current && context.measureText(next).width > maxWidth) {
      parts.push(current);
      current = character;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  lang: CombinedReportPdfInput['lang'],
) {
  const rawTokens = lang === 'en'
    ? text.match(/\S+\s*/g) || []
    : Array.from(text);
  const tokens = rawTokens.flatMap((token) => (
    context.measureText(token).width > maxWidth
      ? splitOversizedToken(context, token, maxWidth)
      : [token]
  ));
  const lines: string[] = [];
  let line = '';

  for (const token of tokens) {
    const candidate = line + token;
    if (line && context.measureText(candidate).width > maxWidth) {
      if (lang !== 'en' && /^[，。！？；：、）】》”’]/.test(token)) {
        line = candidate;
        continue;
      }
      lines.push(line.trimEnd());
      line = token.trimStart();
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line.trimEnd());
  return lines.length ? lines : [''];
}

function drawSeal(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const gradient = context.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, '#d35145');
  gradient.addColorStop(0.58, '#aa3029');
  gradient.addColorStop(1, '#6f1b18');
  context.fillStyle = gradient;
  context.fillRect(x, y, size, size);

  context.strokeStyle = 'rgba(247,234,208,.72)';
  context.lineWidth = 3;
  const inset = size * 0.24;
  const lineWidth = size - inset * 2;
  for (const offset of [0.32, 0.5, 0.68]) {
    const lineY = y + size * offset;
    if (offset === 0.5) {
      context.beginPath();
      context.moveTo(x + inset, lineY);
      context.lineTo(x + inset + lineWidth * 0.35, lineY);
      context.moveTo(x + inset + lineWidth * 0.65, lineY);
      context.lineTo(x + inset + lineWidth, lineY);
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(x + inset, lineY);
      context.lineTo(x + inset + lineWidth, lineY);
      context.stroke();
    }
  }
}

function drawPageChrome(
  context: CanvasRenderingContext2D,
  input: CombinedReportPdfInput,
  pageNumber: number,
) {
  const sans = sansFont(input.lang);
  setFont(context, 19, sans, 600);
  context.fillStyle = '#8a3a32';
  context.fillText(input.brand, PAGE_LEFT, 54);

  setFont(context, 17, sans, 500);
  context.fillStyle = '#8b8377';
  context.textAlign = 'right';
  context.fillText(String(pageNumber).padStart(2, '0'), PAGE_WIDTH - PAGE_RIGHT, 56);
  context.textAlign = 'left';

  context.strokeStyle = '#c9bfaa';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(PAGE_LEFT, 96);
  context.lineTo(PAGE_WIDTH - PAGE_RIGHT, 96);
  context.stroke();

  context.beginPath();
  context.moveTo(PAGE_LEFT, 1650);
  context.lineTo(PAGE_WIDTH - PAGE_RIGHT, 1650);
  context.stroke();
  setFont(context, 15, sans, 400);
  context.fillStyle = '#81796d';
  context.fillText(input.footer, PAGE_LEFT, 1674);
  context.textAlign = 'right';
  context.fillText(input.disclaimer, PAGE_WIDTH - PAGE_RIGHT, 1674);
  context.textAlign = 'left';
}

function drawCover(input: CombinedReportPdfInput) {
  const { canvas, context } = createCanvas();
  const serif = serifFont(input.lang);
  const sans = sansFont(input.lang);
  drawPageChrome(context, input, 1);
  drawSeal(context, PAGE_LEFT, 192, 88);

  setFont(context, 21, sans, 600);
  context.fillStyle = '#9f4138';
  context.fillText(input.brand, PAGE_LEFT, 326);

  setFont(context, 58, serif, 600);
  context.fillStyle = '#1e1d1a';
  let y = 386;
  for (const line of wrapText(context, input.title, PAGE_WIDTH - PAGE_LEFT - PAGE_RIGHT, input.lang)) {
    context.fillText(line, PAGE_LEFT, y);
    y += 78;
  }

  setFont(context, 25, serif, 400);
  context.fillStyle = '#686158';
  y += 18;
  for (const line of wrapText(context, input.subtitle, 900, input.lang)) {
    context.fillText(line, PAGE_LEFT, y);
    y += 42;
  }

  y += 80;
  context.strokeStyle = '#b9ad91';
  context.beginPath();
  context.moveTo(PAGE_LEFT, y);
  context.lineTo(PAGE_WIDTH - PAGE_RIGHT, y);
  context.stroke();
  y += 42;

  const columnWidth = (PAGE_WIDTH - PAGE_LEFT - PAGE_RIGHT - 60) / 2;
  input.details.forEach((detail, index) => {
    const x = PAGE_LEFT + (index % 2) * (columnWidth + 60);
    const rowY = y + Math.floor(index / 2) * 112;
    setFont(context, 17, sans, 500);
    context.fillStyle = '#948b7d';
    context.fillText(detail.label, x, rowY);
    setFont(context, 25, serif, 500);
    context.fillStyle = '#3f3a33';
    context.fillText(detail.value, x, rowY + 34);
  });

  setFont(context, 18, sans, 500);
  context.fillStyle = '#9f4138';
  context.fillText(input.subject, PAGE_LEFT, 1480);
  return canvas;
}

function normalizeBodyLine(line: string) {
  return line
    .replace(/^#{1,6}\s+/, '')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*/g, '')
    .trimEnd();
}

function triggerBlobDownload(blob: Blob, filename: string) {
  if (!blob.size) throw new Error('Generated PDF is empty');

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

export async function createCombinedReportPdfBlob(input: CombinedReportPdfInput) {
  await document.fonts?.ready;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pdf.setProperties({ title: `mingli ${input.title}`, subject: input.subject, author: 'mingli.dev' });
  let writtenPages = 0;
  const writePage = (canvas: HTMLCanvasElement) => {
    if (writtenPages > 0) pdf.addPage();
    const imageData = canvas.toDataURL('image/jpeg', 0.9);
    pdf.addImage(imageData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    canvas.width = 1;
    canvas.height = 1;
    writtenPages += 1;
  };

  writePage(drawCover(input));

  const serif = serifFont(input.lang);
  const sans = sansFont(input.lang);
  let pageNumber = 2;
  let page = createCanvas();
  let y = CONTENT_TOP;
  drawPageChrome(page.context, input, pageNumber);

  const newPage = () => {
    writePage(page.canvas);
    pageNumber += 1;
    page = createCanvas();
    y = CONTENT_TOP;
    drawPageChrome(page.context, input, pageNumber);
  };

  const ensureSpace = (height: number) => {
    if (y + height > CONTENT_BOTTOM) newPage();
  };

  const drawBodyLine = (text: string, bullet: boolean) => {
    const bodyX = bullet ? 154 : 134;
    const bodyWidth = PAGE_WIDTH - PAGE_RIGHT - bodyX;
    setFont(page.context, 26, serif, 400);
    const lines = wrapText(page.context, text, bodyWidth, input.lang);
    lines.forEach((line, lineIndex) => {
      ensureSpace(45);
      setFont(page.context, 26, serif, 400);
      page.context.fillStyle = '#4e4941';
      page.context.fillText(line, bodyX, y);
      if (bullet && lineIndex === 0) {
        page.context.fillStyle = '#9f4138';
        page.context.beginPath();
        page.context.arc(126, y + 15, 4, 0, Math.PI * 2);
        page.context.fill();
      }
      y += 45;
    });
  };

  input.sections.forEach((section, index) => {
    ensureSpace(150);
    setFont(page.context, 19, sans, 600);
    page.context.fillStyle = '#9f4138';
    page.context.fillText(String(index + 1).padStart(2, '0'), PAGE_LEFT, y + 8);

    setFont(page.context, 36, serif, 600);
    page.context.fillStyle = '#27241f';
    const titleLines = wrapText(page.context, section.title, PAGE_WIDTH - PAGE_RIGHT - 144, input.lang);
    titleLines.forEach((line) => {
      page.context.fillText(line, 144, y);
      y += 50;
    });
    y += 12;
    page.context.strokeStyle = '#d8cfbc';
    page.context.beginPath();
    page.context.moveTo(144, y);
    page.context.lineTo(PAGE_WIDTH - PAGE_RIGHT, y);
    page.context.stroke();
    y += 30;

    for (const rawLine of section.body.split(/\r?\n/)) {
      const line = normalizeBodyLine(rawLine);
      if (!line.trim()) {
        y += 18;
        continue;
      }
      if (/^-{3,}$/.test(line.trim())) {
        ensureSpace(34);
        page.context.strokeStyle = '#d8cfbc';
        page.context.beginPath();
        page.context.moveTo(134, y + 10);
        page.context.lineTo(PAGE_WIDTH - PAGE_RIGHT, y + 10);
        page.context.stroke();
        y += 34;
        continue;
      }
      const bullet = /^[-*•]\s+/.test(line.trim());
      drawBodyLine(line.trim().replace(/^[-*•]\s+/, ''), bullet);
      y += 10;
    }
    y += 36;
  });

  writePage(page.canvas);
  const buffer = pdf.output('arraybuffer');
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength === 0) {
    throw new Error('PDF ArrayBuffer output is unavailable');
  }
  return new Blob([buffer], { type: 'application/pdf' });
}

export async function downloadCombinedReportPdf(input: CombinedReportPdfInput) {
  const blob = await createCombinedReportPdfBlob(input);
  triggerBlobDownload(blob, input.filename);
}
