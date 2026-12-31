function SalesChart({ data }) {
  const width = 620
  const height = 220
  const padding = { top: 14, right: 12, bottom: 30, left: 34 }
  const max = Math.max(...data.map((point) => point.value)) * 1.18
  const points = data.map((point, index) => {
    const x = padding.left + index * ((width - padding.left - padding.right) / (data.length - 1))
    const y = padding.top + (1 - point.value / max) * (height - padding.top - padding.bottom)
    return { ...point, x, y }
  })
  const line = points.map(({ x, y }, index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ')
  const area = `${line} L ${points.at(-1).x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels"><span>500 mil</span><span>375 mil</span><span>250 mil</span><span>125 mil</span><span>0</span></div>
      <svg className="sales-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Gráfico de vendas dos últimos dias">
        <defs>
          <linearGradient id="sales-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#0b83d4" stopOpacity=".20" /><stop offset="100%" stopColor="#0b83d4" stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((lineIndex) => {
          const y = padding.top + lineIndex * ((height - padding.top - padding.bottom) / 4)
          return <line key={lineIndex} x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="chart-gridline" />
        })}
        <path d={area} fill="url(#sales-area)" />
        <path d={line} className="chart-line" />
        {points.map(({ x, y, day }, index) => (
          <g key={`${day}-${index}`}>
            <circle cx={x} cy={y} r="4.3" className="chart-point-halo" />
            <circle cx={x} cy={y} r="2.3" className="chart-point" />
            <text x={x} y={height - 7} textAnchor="middle" className="chart-x-label">{day}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export default SalesChart
