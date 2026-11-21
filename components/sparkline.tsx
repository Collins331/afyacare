export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const width = 240
  const height = 64
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * (width - 8) + 4
    const y = height - 8 - ((value - min) / span) * (height - 16)
    return `${x},${y}`
  })

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-16 w-full" role="img" aria-label="Recent trend">
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points.join(" ")}
        className="text-primary"
      />
      {points.map((point) => {
        const [x, y] = point.split(",")
        return <circle key={point} cx={x} cy={y} r="2.5" className="fill-clay" />
      })}
    </svg>
  )
}
