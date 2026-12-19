"use client";

import { useState } from "react";
import { money } from "@/lib/format";

type Point = { label: string; revenue: number; orders: number };

const HEIGHT = 220;
const PAD = { top: 12, right: 8, bottom: 28, left: 64 };
/** Cột bo góc 4px ở đầu dữ liệu, đáy vuông nằm trên trục. */
function barPath(x: number, top: number, width: number, base: number) {
  const r = Math.min(4, width / 2, base - top);
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + width - r} Q${x + width},${top} ${x + width},${top + r} V${base} Z`;
}

const COMPACT = new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 });

/** Biểu đồ cột doanh thu (một chuỗi, một trục). Rê chuột vào cột để xem doanh thu + số đơn. */
export function RevenueChart({ series }: { series: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const width = Math.max(480, series.length * 28 + PAD.left + PAD.right);
  const plotWidth = width - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const max = Math.max(1, ...series.map((point) => point.revenue));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * max);
  const slot = plotWidth / Math.max(1, series.length);
  const barWidth = Math.max(4, Math.min(36, slot - 2));
  const labelEvery = Math.ceil(series.length / 12);
  const active = hover === null ? null : series[hover];

  if (!series.length)
    return <p className="py-10 text-center text-[13px] text-[#646970]">Chưa có doanh thu trong kỳ này.</p>;
  return (
    <div className="relative overflow-x-auto">
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label="Biểu đồ doanh thu theo thời gian"
        className="min-w-[480px]"
      >
        {ticks.map((tick) => {
          const y = PAD.top + plotHeight - (tick / max) * plotHeight;
          return (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} stroke="#f0f0f1" />
              <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#646970">
                {COMPACT.format(tick)}
              </text>
            </g>
          );
        })}
        {series.map((point, index) => {
          const barHeight = (point.revenue / max) * plotHeight;
          const x = PAD.left + index * slot + (slot - barWidth) / 2;
          const y = PAD.top + plotHeight - barHeight;
          return (
            <g key={point.label} onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)}>
              {/* Vùng bắt chuột cao hết cột, lớn hơn chính cột. */}
              <rect x={PAD.left + index * slot} y={PAD.top} width={slot} height={plotHeight} fill="transparent" />
              {barHeight > 0 && (
                <path
                  d={barPath(x, y, barWidth, PAD.top + plotHeight)}
                  fill={hover === index ? "#135e96" : "#2271b1"}
                />
              )}
              {index % labelEvery === 0 && (
                <text
                  x={PAD.left + index * slot + slot / 2}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#646970"
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
        <line
          x1={PAD.left}
          x2={width - PAD.right}
          y1={PAD.top + plotHeight}
          y2={PAD.top + plotHeight}
          stroke="#c3c4c7"
        />
      </svg>
      {active && (
        <div className="pointer-events-none absolute right-2 top-0 border border-[#c3c4c7] bg-white px-3 py-2 text-[12px] shadow">
          <div className="font-semibold">{active.label}</div>
          <div>Doanh thu: {money.format(active.revenue)}</div>
          <div>Đơn đã thanh toán: {active.orders}</div>
        </div>
      )}
      <details className="mt-2 text-[12px] text-[#50575e]">
        <summary className="cursor-pointer">Xem dạng bảng</summary>
        <table className="mt-2 w-full">
          <tbody>
            {series.map((point) => (
              <tr key={point.label} className="border-b border-[#f0f0f1]">
                <td className="py-1">{point.label}</td>
                <td className="py-1 text-right">{money.format(point.revenue)}</td>
                <td className="py-1 text-right">{point.orders} đơn</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
