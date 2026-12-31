import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

function MetricCard({ label, value, icon: Icon, change, direction, note, tone, plain }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon metric-icon--${tone}`}><Icon size={19} strokeWidth={1.8} /></span>
        <span className="metric-menu decorative-ellipsis" aria-hidden="true">···</span>
      </div>
      <p className="metric-label">{label}</p>
      <div className="metric-value">{value}</div>
      <div className="metric-meta">
        <span className={`metric-change${plain ? ' metric-change--plain' : ''}`}>
          {!plain && (direction === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />)}
          {change}
        </span>
        <span>{note}</span>
      </div>
    </article>
  )
}

export default MetricCard
