/**
 * logone 标志（与 public/assets/logone.svg 同一份 32 网格几何）。
 * 方块取 currentColor，页取 --background：深浅主题自动反向，不需要两套图。
 */
const CARD =
  'M11.6 6.8H20.4A4.8 4.8 0 0 1 25.2 11.6V18.4L18.4 25.2H11.6A4.8 4.8 0 0 1 6.8 20.4V11.6A4.8 4.8 0 0 1 11.6 6.8Z'

const LINES = [
  { y: 10.8, width: 12 },
  { y: 15.2, width: 11 },
  { y: 19.6, width: 7.2 },
]

export function BrandMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7.6" fill="currentColor" />
      <path d={CARD} fill="var(--background)" />
      <g fill="currentColor">
        {LINES.map((line) => (
          <rect key={line.y} x="10.2" y={line.y} width={line.width} height="2.4" rx="1.2" />
        ))}
      </g>
    </svg>
  )
}
