"use client";

import { forwardRef, useState } from "react";

/**
 * 精美 SVG 卦象 — 6 爻从下到上,可加品牌水印,可截图分享
 */
export const HexagramSVG = forwardRef<SVGSVGElement, {
  id: number;
  name: string;
  size?: number;
  showWatermark?: boolean;
}>(function HexagramSVG(
  { id, name, size = 280, showWatermark = true },
  ref
) {
  // 6 爻从下到上:bit 0 (初爻) -> bit 5 (上爻)
  const lines = [0, 1, 2, 3, 4, 5].map((i) => {
    const upperBit = (id >> (i + 3)) & 1;
    const lowerBit = (id >> i) & 1;
    return i < 3 ? lowerBit : upperBit;
  });

  const lineWidth = size * 0.7;
  const lineHeight = 10;
  const gap = 16;
  const startY = (size - (6 * lineHeight + 5 * gap)) / 2;
  const xCenter = size / 2;

  return (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      className="select-none"
    >
      <defs>
        <linearGradient id="hexGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="oklch(0.65 0.18 25)" />
          <stop offset="100%" stopColor="oklch(0.45 0.16 22)" />
        </linearGradient>
      </defs>
      {/* 背景 (透明 / 不画,让父元素控制) */}

      {/* 6 爻 */}
      {lines.map((y, i) => {
        const yi = startY + i * (lineHeight + gap);
        return (
          <g key={i} transform={`translate(0, ${yi})`}>
            {y === 1 ? (
              <rect
                x={xCenter - lineWidth / 2}
                y={0}
                width={lineWidth}
                height={lineHeight}
                rx={2}
                fill="url(#hexGradient)"
              />
            ) : (
              <>
                <rect
                  x={xCenter - lineWidth / 2}
                  y={0}
                  width={lineWidth * 0.45}
                  height={lineHeight}
                  rx={2}
                  fill="url(#hexGradient)"
                />
                <rect
                  x={xCenter + lineWidth * 0.05}
                  y={0}
                  width={lineWidth * 0.45}
                  height={lineHeight}
                  rx={2}
                  fill="url(#hexGradient)"
                />
              </>
            )}
            {/* 爻位标 */}
            <text
              x={xCenter - lineWidth / 2 - 16}
              y={lineHeight - 1}
              fontSize="9"
              fill="oklch(0.55 0.01 60)"
              textAnchor="end"
              fontFamily="system-ui"
            >
              {i === 0 ? "初" : i === 5 ? "上" : ["二", "三", "四", "五"][i - 1]}
            </text>
          </g>
        );
      })}

      {/* 卦名 */}
      <text
        x={xCenter}
        y={size - 28}
        fontSize="20"
        fontWeight="700"
        textAnchor="middle"
        fill="oklch(0.55 0.18 25)"
        fontFamily="'Noto Serif SC', 'Songti SC', serif"
      >
        {name}
      </text>

      {/* 水印 */}
      {showWatermark && (
        <text
          x={xCenter}
          y={size - 8}
          fontSize="9"
          textAnchor="middle"
          fill="oklch(0.55 0.01 60)"
          opacity={0.6}
          fontFamily="monospace"
        >
          问卦 mingli.ai
        </text>
      )}
    </svg>
  );
});

/**
 * 截图按钮 — 把 svg 导出成 png 下载
 */
export function HexagramShareButton({
  svgRef,
  hexName,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  hexName: string;
}) {
  const [downloading, setDownloading] = useState(false);

  async function download() {
    const svg = svgRef.current;
    if (!svg) return;
    setDownloading(true);
    try {
      const xml = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = svg.clientWidth * 2;
        canvas.height = svg.clientHeight * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => {
          if (!b) return;
          const link = document.createElement('a');
          link.href = URL.createObjectURL(b);
          link.download = `mingli-${hexName}.png`;
          link.click();
        }, 'image/png');
        URL.revokeObjectURL(url);
        setDownloading(false);
      };
      img.src = url;
    } catch (e) {
      console.error('download failed', e);
      setDownloading(false);
    }
  }

  return (
    <button
      onClick={download}
      disabled={downloading}
      className="text-xs px-3 py-1.5 rounded-md border border-border/60 text-muted-foreground hover:text-foreground hover:border-border transition-colors"
    >
      {downloading ? '生成中…' : '⤓ 保存为图片'}
    </button>
  );
}
