export const dashboardData = {
  metrics: {
    daySales: 386500,
    monthRevenue: 8247500,
    pendingOrders: 18,
    production: 4280,
    availableStock: 1246,
    monthlyExpenses: 3172000,
  },
  sales: {
    week: [
      { day: 'Seg', value: 245 },
      { day: 'Ter', value: 310 },
      { day: 'Qua', value: 278 },
      { day: 'Qui', value: 382 },
      { day: 'Sex', value: 340 },
      { day: 'Sáb', value: 455 },
      { day: 'Dom', value: 386 },
    ],
    month: [
      { day: '01', value: 220 },
      { day: '05', value: 280 },
      { day: '09', value: 245 },
      { day: '13', value: 370 },
      { day: '17', value: 325 },
      { day: '21', value: 430 },
      { day: '25', value: 360 },
      { day: '29', value: 488 },
    ],
  },
  salesChange: { week: '8,6%', month: '6,9%' },
  orders: [
    { id: 'BO-2025', customer: 'Cliente demonstração 01', items: '2 × Bidão 20L', amount: 7000, status: 'Em distribuição', time: '10:42' },
    { id: 'BO-2024', customer: 'Cliente demonstração 02', items: '1 × Bidão 10L', amount: 2500, status: 'Pendente', time: '10:18' },
    { id: 'BO-2023', customer: 'Cliente demonstração 03', items: '4 × Bidão 5L', amount: 6000, status: 'Confirmada', time: '09:56' },
    { id: 'BO-2022', customer: 'Cliente demonstração 04', items: '3 × Bidão 20L', amount: 10500, status: 'Entregue', time: '09:31' },
  ],
  activity: [
    { type: 'production', title: 'Produção diária registada', description: '4.280 litros adicionados ao stock', time: 'Há 12 min' },
    { type: 'order', title: 'Nova encomenda recebida', description: 'Encomenda BO-2025 · 7.000 Kz', time: 'Há 28 min' },
    { type: 'delivery', title: 'Entrega concluída', description: 'Encomenda BO-2022 marcada como entregue', time: 'Há 54 min' },
  ],
}

export const demoStorageKey = 'bobo-dashboard-demo-v1'
