import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ChartNoAxesCombined,
  Clock3,
  Droplets,
  Ellipsis,
  Factory,
  Plus,
  ShoppingCart,
  Truck,
  Wallet,
} from 'lucide-react'
import MetricCard from '../../components/MetricCard.jsx'
import SalesChart from '../../components/SalesChart.jsx'
import { getDashboardData } from '../../services/dashboardService.js'
import { subscribeToOperations } from '../../services/operationsService.js'
import { currency, formatKz } from '../../utils/formatters.js'

const today = new Intl.DateTimeFormat('pt-AO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  .format(new Date())

const metricCards = [
  { key: 'daySales', label: 'Vendas de hoje', icon: Banknote, change: '+12,8%', direction: 'up', note: 'vs. dia anterior', tone: 'blue' },
  { key: 'monthRevenue', label: 'Receita mensal', icon: ChartNoAxesCombined, change: '+8,2%', direction: 'up', note: 'vs. mês anterior', tone: 'green' },
  { key: 'pendingOrders', label: 'Encomendas pendentes', icon: ShoppingCart, change: '3 urgentes', direction: 'down', note: 'requerem atenção', tone: 'amber', plain: true },
  { key: 'production', label: 'Produção de hoje', icon: Droplets, change: '+5,4%', direction: 'up', note: 'vs. média diária', tone: 'violet', suffix: ' L' },
]

const statusClass = {
  'Em distribuição': 'status status--delivery',
  Pendente: 'status status--pending',
  Confirmada: 'status status--confirmed',
  Entregue: 'status status--delivered',
  'Em preparação': 'status status--confirmed',
  Cancelada: 'status status--pending',
}

function loadDashboardState() {
  try {
    return { data: getDashboardData(), error: '' }
  } catch (error) {
    return { data: null, error: `Não foi possível carregar o dashboard: ${error.message}` }
  }
}

function DashboardPage() {
  const [dashboard, setDashboard] = useState(loadDashboardState)
  const [period, setPeriod] = useState('week')
  const [search, setSearch] = useState('')
  useEffect(() => subscribeToOperations(() => setDashboard(loadDashboardState())), [])
  const { data, error } = dashboard
  if (!data) return <div className="module-notice module-notice--error" role="alert">{error}</div>
  const filteredOrders = data.orders.filter((order) => `${order.id} ${order.customer}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="dashboard-page">
      {data.isDemo && <div className="demo-banner"><span className="demo-badge">DEMONSTRAÇÃO</span><span>Os dados apresentados são fictícios e destinam-se apenas à demonstração da plataforma.</span></div>}
      <section className="page-heading">
        <div><div className="eyebrow">{today} <span /></div><h1>Bom dia, equipa <span className="wave">✳</span></h1><p>Aqui está o resumo da operação da BOBO Água.</p></div>
        <Link className="primary-button" to="/admin/vendas"><Plus size={17} /> Registar venda</Link>
      </section>

      <section className="metrics-grid" aria-label="Indicadores principais">
        {metricCards.map(({ key, label, icon: Icon, change, direction, note, tone, plain, suffix }) => {
          const value = data.metrics[key]
          const display = key === 'pendingOrders' ? value : key === 'production' ? `${currency.format(value)}${suffix}` : formatKz(value)
          return <MetricCard key={key} label={label} value={display} icon={Icon} change={data.isDemo ? change : 'Real'} direction={direction} note={data.isDemo ? note : 'registado no sistema'} tone={tone} plain={plain} />
        })}
      </section>

      <div className="dashboard-main-grid">
        <section className="panel sales-panel">
          <div className="panel-heading">
            <div><h2>Visão geral das vendas</h2><p>Acompanhe o desempenho da sua operação</p></div>
            <label className="select-control"><CalendarDays size={15} /><select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Período do gráfico"><option value="week">Esta semana</option><option value="month">Este mês</option></select></label>
          </div>
          <div className="chart-legend"><span /><strong>Vendas</strong><small>Receita em Kz</small></div>
          <SalesChart data={data.sales[period]} />
          <div className="chart-summary"><span>Receita total no período</span><strong>{formatKz(data.sales[period].reduce((total, point) => total + point.value, 0) * 1000)}</strong><span className="summary-up"><ArrowUpRight size={14} /> {data.isDemo ? data.salesChange[period] : 'dados registados'}</span></div>
        </section>

        <section className="panel operations-panel">
          <div className="panel-heading"><div><h2>Resumo operacional</h2><p>Estado da operação hoje</p></div><span className="panel-ellipsis" aria-hidden="true"><Ellipsis size={19} /></span></div>
          <div className="stock-heading"><span className="stock-symbol"><Droplets size={18} /></span><div><strong>Stock disponível</strong><small>Bidões prontos para venda</small></div></div>
          <div className="stock-amount">{currency.format(data.metrics.availableStock)} <span>unidades</span></div>
          <div className="stock-progress"><span style={{ width: `${Math.min(100, (data.metrics.availableStock / 1500) * 100)}%` }} /></div>
          <div className="stock-scale"><span>0</span><span>Meta: 1.500 bidões</span></div>
          <div className="operation-divider" />
          <div className="operation-row"><span className="operation-icon operation-icon--blue"><Factory size={16} /></span><span><strong>Produção hoje</strong><small>Litros produzidos</small></span><b>{currency.format(data.metrics.production)} L</b></div>
          <div className="operation-row"><span className="operation-icon operation-icon--green"><Truck size={16} /></span><span><strong>Entregas em curso</strong><small>Rotas activas</small></span><b>{data.deliveriesInProgress === undefined ? '—' : String(data.deliveriesInProgress).padStart(2, '0')}</b></div>
          <div className="operation-row"><span className="operation-icon operation-icon--blue"><Wallet size={16} /></span><span><strong>Despesas do mês</strong><small>Custos operacionais</small></span><b>{formatKz(data.metrics.monthlyExpenses)}</b></div>
          <Link className="text-link" to="/admin/stock">Ver detalhe do stock <ArrowUpRight size={14} /></Link>
        </section>
      </div>

      <div className="dashboard-bottom-grid">
        <section className="panel orders-panel">
          <div className="panel-heading orders-heading">
            <div><h2>Encomendas recentes</h2><p>Últimas encomendas recebidas</p></div>
            <div className="orders-actions"><input className="order-search" placeholder="Pesquisar..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Pesquisar encomendas" /><Link className="subtle-button" to="/admin/encomendas">Ver todas <ArrowUpRight size={13} /></Link></div>
          </div>
          <div className="table-scroll">
            <table><thead><tr><th>ENCOMENDA</th><th>CLIENTE</th><th>VALOR</th><th>ESTADO</th><th>HORA</th></tr></thead>
              <tbody>{filteredOrders.length ? filteredOrders.map((order) => <tr key={order.id}><td><strong className="order-id">{order.id}</strong><small>{order.items}</small></td><td>{order.customer}</td><td className="order-amount">{formatKz(order.amount)}</td><td><span className={statusClass[order.status]}><i />{order.status}</span></td><td className="order-time">{order.time}</td></tr>) : <tr><td className="empty-orders" colSpan="5">Nenhuma encomenda corresponde à pesquisa.</td></tr>}</tbody>
            </table>
          </div>
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading"><div><h2>Actividade recente</h2><p>Actualizações da equipa</p></div><span className="panel-ellipsis" aria-hidden="true"><Ellipsis size={19} /></span></div>
          <div className="activity-list">{data.activity.map((item, index) => {
            const Icon = item.type === 'production' ? Droplets : item.type === 'order' ? ShoppingCart : Truck
            return <div className="activity-item" key={`${item.type}-${index}`}><div className={`activity-icon activity-icon--${item.type}`}><Icon size={15} /></div><div className="activity-copy"><strong>{item.title}</strong><span>{item.description}</span></div><time><Clock3 size={12} />{item.time}</time></div>
          })}</div>
          <Link className="text-link activity-link" to="/admin/relatorios">Ver toda a actividade <ArrowUpRight size={14} /></Link>
        </section>
      </div>
      <div className="dashboard-footnote"><Droplets size={14} /> A operação está estável. Última actualização há poucos minutos.</div>
    </div>
  )
}

export default DashboardPage
