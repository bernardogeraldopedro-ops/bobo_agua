import { dashboardData, demoStorageKey } from '../data/dashboardData.js'
import { getOperationsData } from './operationsService.js'
import { localDateValue } from '../utils/formatters.js'

export function getDashboardData() {
  let savedData = window.localStorage.getItem(demoStorageKey)
  if (!savedData) {
    window.localStorage.setItem(demoStorageKey, JSON.stringify(dashboardData))
    savedData = JSON.stringify(dashboardData)
  }

  const savedDashboard = JSON.parse(savedData)
  const operations = getOperationsData()
  const hasActivity = operations.production.length || operations.sales.length || operations.orders.length ||
    operations.movements.length || operations.expenses.length
  if (!hasActivity) return { ...dashboardData, ...savedDashboard, isDemo: true }

  const now = new Date()
  const today = localDateValue(now)
  const month = today.slice(0, 7)
  const realizedSales = [
    ...operations.sales,
    ...operations.orders.filter((order) => order.status === 'Entregue'),
  ]
  const salesToday = realizedSales.filter((sale) => sale.date === today)
  const salesThisMonth = realizedSales.filter((sale) => sale.date.startsWith(month))
  const recentDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now)
    date.setDate(now.getDate() - (6 - index))
    const key = localDateValue(date)
    const value = realizedSales.filter((sale) => sale.date === key).reduce((sum, sale) => sum + sale.total, 0)
    return { day: new Intl.DateTimeFormat('pt-AO', { weekday: 'short' }).format(date), value: value / 1000 }
  })
  const monthPoints = Array.from({ length: 8 }, (_, index) => {
    const day = Math.max(1, Math.round((index * (now.getDate() - 1)) / 7) + 1)
    const key = `${month}-${String(day).padStart(2, '0')}`
    const value = realizedSales.filter((sale) => sale.date === key).reduce((sum, sale) => sum + sale.total, 0)
    return { day: String(day).padStart(2, '0'), value: value / 1000 }
  })
  const recentOrders = operations.orders.slice(0, 5).map((order) => ({
    id: order.code,
    customer: order.customer,
    items: order.items.map((item) => `${item.quantity} × ${item.name}`).join(', '),
    amount: order.total,
    status: order.status,
    time: new Intl.DateTimeFormat('pt-AO', { hour: '2-digit', minute: '2-digit' }).format(new Date(order.createdAt)),
  }))
  const activity = [
    ...operations.production.map((item) => ({ type: 'production', title: 'Produção registada', description: `${item.liters.toLocaleString('pt-AO')} litros · ${item.responsible}`, date: item.createdAt })),
    ...operations.orders.map((item) => ({ type: 'order', title: 'Encomenda actualizada', description: `${item.code} · ${item.status}`, date: item.history[0]?.date || item.createdAt })),
    ...operations.sales.map((item) => ({ type: 'order', title: 'Venda registada', description: `${item.customer} · ${item.total.toLocaleString('pt-AO')} Kz`, date: item.createdAt })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  return {
    ...dashboardData,
    ...savedDashboard,
    isDemo: false,
    metrics: {
      daySales: salesToday.reduce((sum, sale) => sum + sale.total, 0),
      monthRevenue: salesThisMonth.reduce((sum, sale) => sum + sale.total, 0),
      pendingOrders: operations.orders.filter((order) => order.status === 'Pendente').length,
      production: operations.production.filter((item) => item.date === today).reduce((sum, item) => sum + item.liters, 0),
      availableStock: Object.values(operations.inventory.fullCans).reduce((sum, count) => sum + count, 0),
      monthlyExpenses: operations.expenses.filter((item) => item.date.startsWith(month)).reduce((sum, item) => sum + item.amount, 0),
    },
    sales: { week: recentDays, month: monthPoints },
    orders: recentOrders,
    activity: activity.map(({ date, ...item }) => ({
      ...item,
      time: new Intl.DateTimeFormat('pt-AO', { hour: '2-digit', minute: '2-digit' }).format(new Date(date)),
    })),
    deliveriesInProgress: operations.deliveries.filter((item) => item.status === 'Em curso').length,
  }
}
