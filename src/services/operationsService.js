const storageKey = 'bobo-operations-v1'
export const cartStorageKey = 'bobo-store-cart-v1'
export const capacities = [5, 6, 10, 20, 25]
export const orderStatuses = ['Pendente', 'Confirmada', 'Em preparação', 'Em distribuição', 'Entregue', 'Cancelada']
export const paymentMethods = ['Dinheiro', 'Transferência bancária', 'Multicaixa/TPA']
export const expenseCategories = ['Energia eléctrica', 'Combustível', 'Manutenção', 'Salários', 'Transporte', 'Outros']
export const deliveryStatuses = ['Pendente', 'Em curso', 'Concluída', 'Cancelada']

export const defaultSettings = {
  company: {
    name: 'BOBO',
    logo: '',
    description: '',
    phone: '',
    email: '',
    address: '',
    municipality: '',
    province: '',
  },
  commerce: {
    openingTime: '08:00',
    closingTime: '17:00',
    days: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
    contactPhone: '',
    contactEmail: '',
    storeDescription: '',
  },
  delivery: {
    zones: [],
    estimatedTime: '',
    minimumOrder: 0,
  },
  payments: Object.fromEntries(paymentMethods.map((method) => [method, true])),
  stock: {
    minimumByCapacity: Object.fromEntries(capacities.map((capacity) => [capacity, 0])),
    lowStockAlerts: true,
    inventoryControl: 'strict',
  },
  appearance: {
    primaryColor: '#087ccb',
    secondaryColor: '#ffffff',
    storeName: 'BOBO Água',
  },
}

function createId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`}`
}

function createInitialData() {
  return {
    version: 1,
    products: capacities.map((capacity) => ({
      id: createId('prd'),
      code: `BO-${capacity}L`,
      name: `Bidão ${capacity}L`,
      capacity,
      price: 0,
      description: '',
      active: true,
    })),
    production: [],
    inventory: {
      waterLiters: 0,
      fullCans: Object.fromEntries(capacities.map((capacity) => [capacity, 0])),
      emptyCans: 0,
      minWaterLiters: 100,
    },
    movements: [],
    sales: [],
    orders: [],
    clients: [],
    deliveries: [],
    expenses: [],
    settings: structuredClone(defaultSettings),
  }
}

function readData() {
  const raw = window.localStorage.getItem(storageKey)
  if (!raw) {
    const initialData = createInitialData()
    window.localStorage.setItem(storageKey, JSON.stringify(initialData))
    return initialData
  }
  const data = JSON.parse(raw)
  if (data.version !== 1) throw new Error('Os dados guardados têm uma versão não suportada.')
  data.settings = {
    ...structuredClone(defaultSettings),
    ...data.settings,
    company: { ...defaultSettings.company, ...data.settings?.company },
    commerce: { ...defaultSettings.commerce, ...data.settings?.commerce },
    delivery: { ...defaultSettings.delivery, ...data.settings?.delivery },
    payments: { ...defaultSettings.payments, ...data.settings?.payments },
    stock: { ...defaultSettings.stock, ...data.settings?.stock, minimumByCapacity: { ...defaultSettings.stock.minimumByCapacity, ...data.settings?.stock?.minimumByCapacity } },
    appearance: { ...defaultSettings.appearance, ...data.settings?.appearance },
  }
  return data
}

function writeData(data) {
  window.localStorage.setItem(storageKey, JSON.stringify(data))
  window.dispatchEvent(new Event('bobo-data-change'))
  return data
}

function updateData(change) {
  const data = readData()
  change(data)
  writeData(data)
  return data
}

function requiredText(value, label) {
  const result = String(value ?? '').trim()
  if (!result) throw new Error(`${label} é obrigatório.`)
  return result
}

function positiveNumber(value, label, allowZero = false) {
  const result = Number(value)
  if (!Number.isFinite(result) || (allowZero ? result < 0 : result <= 0)) {
    throw new Error(`${label} deve ser ${allowZero ? 'igual ou superior a zero' : 'superior a zero'}.`)
  }
  return result
}

function findById(list, id, label) {
  const entry = list.find((item) => item.id === id)
  if (!entry) throw new Error(`${label} não encontrado.`)
  return entry
}

function reservedCans(data, capacity, exceptOrderId = null) {
  return data.orders.reduce((total, order) => {
    if (order.id === exceptOrderId || !['Confirmada', 'Em preparação', 'Em distribuição'].includes(order.status)) return total
    return total + order.items.reduce((sum, item) => sum + (Number(item.capacity) === capacity ? item.quantity : 0), 0)
  }, 0)
}

function reservedLiters(data) {
  return data.orders.reduce((total, order) => {
    if (!['Confirmada', 'Em preparação', 'Em distribuição'].includes(order.status)) return total
    return total + order.items.reduce((sum, item) => sum + item.quantity * item.capacity, 0)
  }, 0)
}

function packedLiters(data, capacityAdjustment = null) {
  return capacities.reduce((total, capacity) => {
    const cans = data.inventory.fullCans[capacity] + (capacityAdjustment?.capacity === capacity ? capacityAdjustment.amount : 0)
    return total + cans * capacity
  }, 0)
}

function validateOrderItems(data, items) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('Adicione pelo menos um produto.')
  return items.map(({ productId, quantity }) => {
    const product = findById(data.products, productId, 'Produto')
    if (!product.active) throw new Error(`O produto ${product.name} está inactivo.`)
    return {
      productId: product.id,
      code: product.code,
      name: product.name,
      capacity: product.capacity,
      quantity: positiveNumber(quantity, 'Quantidade'),
      unitPrice: positiveNumber(product.price, `Preço de ${product.name}`),
    }
  })
}

function ensureAvailable(data, items) {
  const requested = new Map()
  for (const item of items) requested.set(item.capacity, (requested.get(item.capacity) || 0) + item.quantity)
  for (const [capacity, quantity] of requested) {
    const available = data.inventory.fullCans[capacity] - reservedCans(data, capacity)
    if (quantity > available) {
      throw new Error(`Stock insuficiente para bidões de ${capacity} L: ${available} disponível(eis).`)
    }
  }
}

function ensureStoreAvailability(data, items) {
  ensureAvailable(data, items)
  const requestedLiters = items.reduce((sum, item) => sum + item.quantity * item.capacity, 0)
  if (data.inventory.waterLiters - reservedLiters(data) < requestedLiters) {
    throw new Error('Stock de água insuficiente para os produtos seleccionados.')
  }
}

function addMovement(data, movement) {
  data.movements.unshift({ id: createId('mov'), date: new Date().toISOString(), ...movement })
}

export function getOperationsData() {
  return readData()
}

export function getProductAvailability(productId) {
  const data = readData()
  const product = findById(data.products, productId, 'Produto')
  if (!product.active || product.price <= 0) return 0
  const availableCans = Math.max(0, data.inventory.fullCans[product.capacity] - reservedCans(data, product.capacity))
  const availableLiters = Math.max(0, data.inventory.waterLiters - reservedLiters(data))
  return Math.max(0, Math.min(availableCans, Math.floor(availableLiters / product.capacity)))
}

export function saveSettings(input) {
  return updateData((data) => {
    const settings = {
      company: { ...data.settings.company, ...input.company },
      commerce: { ...data.settings.commerce, ...input.commerce },
      delivery: { ...data.settings.delivery, ...input.delivery },
      payments: { ...data.settings.payments, ...input.payments },
      stock: { ...data.settings.stock, ...input.stock },
      appearance: { ...data.settings.appearance, ...input.appearance },
    }
    settings.company.name = requiredText(settings.company.name, 'Nome comercial')
    settings.appearance.storeName = requiredText(settings.appearance.storeName, 'Nome apresentado na loja')
    settings.delivery.minimumOrder = positiveNumber(settings.delivery.minimumOrder, 'Valor mínimo de encomenda', true)
    settings.delivery.zones = settings.delivery.zones.map((zone) => ({
      name: requiredText(zone.name, 'Nome da zona'),
      fee: positiveNumber(zone.fee, 'Taxa de entrega', true),
    }))
    settings.delivery.zones = settings.delivery.zones.map((zone) => ({ ...zone, fee: Number(zone.fee) }))
    if (!Array.isArray(settings.commerce.days)) throw new Error('Seleccione os dias de funcionamento.')
    if (!['strict', 'advisory'].includes(settings.stock.inventoryControl)) throw new Error('Preferência de controlo de inventário inválida.')
    for (const capacity of capacities) {
      settings.stock.minimumByCapacity[capacity] = Number(positiveNumber(settings.stock.minimumByCapacity[capacity] || 0, `Stock mínimo de ${capacity} L`, true))
    }
    for (const method of paymentMethods) settings.payments[method] = Boolean(settings.payments[method])
    data.settings = settings
  })
}

export function subscribeToOperations(listener) {
  window.addEventListener('bobo-data-change', listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener('bobo-data-change', listener)
    window.removeEventListener('storage', listener)
  }
}

export function saveProduct(input, id = null) {
  return updateData((data) => {
    const product = {
      id: id || createId('prd'),
      code: requiredText(input.code, 'Código').toUpperCase(),
      name: requiredText(input.name, 'Nome'),
      capacity: Number(input.capacity),
      price: positiveNumber(input.price, 'Preço'),
      description: String(input.description || '').trim(),
      active: Boolean(input.active),
    }
    if (!capacities.includes(product.capacity)) throw new Error('Seleccione uma capacidade válida.')
    if (data.products.some((item) => item.code.toLowerCase() === product.code.toLowerCase() && item.id !== id)) {
      throw new Error('Já existe um produto com este código.')
    }
    if (id) data.products[data.products.findIndex((item) => item.id === id)] = product
    else data.products.unshift(product)
  })
}

export function deleteProduct(id) {
  return updateData((data) => {
    findById(data.products, id, 'Produto')
    if (data.sales.some((sale) => sale.items.some((item) => item.productId === id)) ||
      data.orders.some((order) => order.items.some((item) => item.productId === id))) {
      throw new Error('Este produto tem movimentos associados e não pode ser eliminado. Pode desactivá-lo.')
    }
    data.products = data.products.filter((item) => item.id !== id)
  })
}

export function saveProduction(input) {
  return updateData((data) => {
    const liters = positiveNumber(input.liters, 'Quantidade produzida')
    const filled = positiveNumber(input.filled, 'Bidões preenchidos', true)
    const capacity = Number(input.capacity)
    if (!capacities.includes(capacity)) throw new Error('Seleccione uma capacidade válida.')
    if (filled > data.inventory.emptyCans) throw new Error('Não existem bidões vazios suficientes para esta produção.')
    if (liters < filled * capacity) throw new Error('Os litros produzidos não cobrem a capacidade dos bidões preenchidos.')
    const entry = {
      id: createId('prd'),
      date: requiredText(input.date, 'Data de produção'),
      liters,
      filled,
      capacity,
      responsible: requiredText(input.responsible, 'Responsável'),
      notes: String(input.notes || '').trim(),
      createdAt: new Date().toISOString(),
    }
    data.production.unshift(entry)
    data.inventory.waterLiters += liters
    data.inventory.fullCans[capacity] += filled
    data.inventory.emptyCans -= filled
    addMovement(data, { type: 'Produção', liters, capacity, fullCans: filled, emptyCans: -filled, description: `Produção registada por ${entry.responsible}` })
  })
}

export function updateStockSettings(input) {
  return updateData((data) => {
    data.inventory.minWaterLiters = positiveNumber(input.minWaterLiters, 'Stock mínimo', true)
  })
}

export function registerStockMovement(input) {
  return updateData((data) => {
    const direction = input.direction === 'out' ? -1 : 1
    const capacity = Number(input.capacity)
    const liters = positiveNumber(input.liters || 0, 'Litros', true) * direction
    const fullCans = positiveNumber(input.fullCans || 0, 'Bidões cheios', true) * direction
    const emptyCans = positiveNumber(input.emptyCans || 0, 'Bidões vazios', true) * direction
    if (![liters, fullCans, emptyCans].some((amount) => amount !== 0)) throw new Error('Indique pelo menos uma quantidade para o movimento.')
    if (!capacities.includes(capacity) && fullCans !== 0) throw new Error('Seleccione a capacidade dos bidões.')
    if (data.inventory.waterLiters + liters < 0) throw new Error('Movimento recusado: o stock de água ficaria negativo.')
    if (data.inventory.waterLiters + liters < reservedLiters(data)) throw new Error('Movimento recusado: a água está reservada para encomendas confirmadas.')
    if (fullCans < 0 && data.inventory.fullCans[capacity] - reservedCans(data, capacity) + fullCans < 0) {
      throw new Error('Movimento recusado: quantidade superior aos bidões disponíveis para venda.')
    }
    if (data.inventory.waterLiters + liters < packedLiters(data, { capacity, amount: fullCans })) {
      throw new Error('Movimento recusado: os litros disponíveis não cobrem todos os bidões cheios.')
    }
    if (data.inventory.emptyCans + emptyCans < 0) throw new Error('Movimento recusado: o stock de bidões vazios ficaria negativo.')
    data.inventory.waterLiters += liters
    data.inventory.emptyCans += emptyCans
    if (fullCans) data.inventory.fullCans[capacity] += fullCans
    addMovement(data, { type: direction > 0 ? 'Entrada' : 'Saída', liters, capacity: fullCans ? capacity : null, fullCans, emptyCans, description: requiredText(input.description, 'Descrição') })
  })
}

export function saveSale(input) {
  return updateData((data) => {
    const items = validateOrderItems(data, input.items)
    ensureAvailable(data, items)
    const saleLiters = items.reduce((sum, item) => sum + item.quantity * item.capacity, 0)
    if (data.inventory.waterLiters - saleLiters < reservedLiters(data)) {
      throw new Error('Stock de água insuficiente: existem encomendas confirmadas com stock reservado.')
    }
    for (const item of items) {
      if (data.inventory.waterLiters < item.quantity * item.capacity) throw new Error(`Stock de água insuficiente para ${item.name}.`)
      data.inventory.fullCans[item.capacity] -= item.quantity
      data.inventory.waterLiters -= item.quantity * item.capacity
    }
    const sale = {
      id: createId('sale'),
      customer: requiredText(input.customer, 'Cliente'),
      clientId: data.clients.find((client) => client.name.toLowerCase() === String(input.customer).trim().toLowerCase())?.id || null,
      items,
      total: items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
      payment: paymentMethods.includes(input.payment) ? input.payment : (() => { throw new Error('Seleccione uma forma de pagamento válida.') })(),
      date: requiredText(input.date, 'Data'),
      createdAt: new Date().toISOString(),
    }
    data.sales.unshift(sale)
    addMovement(data, { type: 'Venda', liters: -items.reduce((sum, item) => sum + item.quantity * item.capacity, 0), fullCans: -items.reduce((sum, item) => sum + item.quantity, 0), description: `Venda ${sale.id} · ${sale.customer}` })
  })
}

export function saveOrder(input) {
  return updateData((data) => {
    const items = validateOrderItems(data, input.items)
    if (input.validateAvailability) ensureStoreAvailability(data, items)
    if (input.payment && (!paymentMethods.includes(input.payment) || !data.settings.payments[input.payment])) {
      throw new Error('A forma de pagamento seleccionada não está disponível.')
    }
    const phone = String(input.phone || '').trim()
    const client = data.clients.find((entry) => (phone && entry.phone === phone) ||
      (!phone && entry.name.toLowerCase() === String(input.customer).trim().toLowerCase()))
    const customer = requiredText(input.customer, 'Cliente')
    const address = requiredText(input.address, 'Endereço')
    if (client) {
      client.name = customer
      if (phone) client.phone = phone
      client.address = address
      client.municipality = String(input.municipality || client.municipality || '').trim()
      client.neighborhood = String(input.neighborhood || client.neighborhood || '').trim()
      client.reference = String(input.reference || client.reference || '').trim()
    } else if (phone) {
      data.clients.unshift({
        id: createId('cli'),
        name: customer,
        phone,
        address,
        municipality: String(input.municipality || '').trim(),
        neighborhood: String(input.neighborhood || '').trim(),
        reference: String(input.reference || '').trim(),
      })
    }
    const clientId = client?.id || data.clients.find((entry) => entry.phone === phone)?.id || null
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
    const deliveryFee = positiveNumber(input.deliveryFee || 0, 'Taxa de entrega', true)
    const order = {
      id: createId('ord').toUpperCase(),
      code: requiredText(input.code, 'Código da encomenda').toUpperCase(),
      customer,
      clientId,
      phone,
      address,
      municipality: String(input.municipality || '').trim(),
      neighborhood: String(input.neighborhood || '').trim(),
      reference: String(input.reference || '').trim(),
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      payment: input.payment || '',
      status: 'Pendente',
      date: requiredText(input.date, 'Data'),
      history: [{ status: 'Pendente', date: new Date().toISOString(), note: 'Encomenda criada.' }],
      createdAt: new Date().toISOString(),
    }
    if (data.orders.some((item) => item.code.toLowerCase() === order.code.toLowerCase())) throw new Error('Já existe uma encomenda com este código.')
    data.orders.unshift(order)
  })
}

export function updateOrderStatus(id, status) {
  return updateData((data) => {
    const order = findById(data.orders, id, 'Encomenda')
    const allowed = {
      Pendente: ['Confirmada', 'Cancelada'],
      Confirmada: ['Em preparação', 'Cancelada'],
      'Em preparação': ['Em distribuição', 'Cancelada'],
      'Em distribuição': ['Entregue', 'Cancelada'],
      Entregue: [],
      Cancelada: [],
    }
    if (!orderStatuses.includes(status)) throw new Error('Estado de encomenda inválido.')
    if (order.status === status) throw new Error('A encomenda já se encontra neste estado.')
    if (!allowed[order.status].includes(status)) throw new Error(`Não é possível alterar uma encomenda de "${order.status}" para "${status}".`)
    if (status === 'Confirmada') {
      ensureAvailable(data, order.items)
      const requestedLiters = order.items.reduce((sum, item) => sum + item.quantity * item.capacity, 0)
      if (data.inventory.waterLiters - reservedLiters(data) < requestedLiters) {
        throw new Error('Stock de água insuficiente para confirmar esta encomenda.')
      }
    }
    if (status === 'Entregue') {
      for (const item of order.items) {
        if (data.inventory.waterLiters < item.quantity * item.capacity) throw new Error('Stock de água insuficiente para concluir a entrega.')
        data.inventory.fullCans[item.capacity] -= item.quantity
        data.inventory.waterLiters -= item.quantity * item.capacity
      }
      addMovement(data, { type: 'Encomenda entregue', liters: -order.items.reduce((sum, item) => sum + item.quantity * item.capacity, 0), fullCans: -order.items.reduce((sum, item) => sum + item.quantity, 0), description: `Encomenda ${order.code} entregue` })
    }
    order.status = status
    order.history.unshift({ status, date: new Date().toISOString(), note: `Estado actualizado para ${status}.` })
    if (status === 'Entregue') {
      const delivery = data.deliveries.find((item) => item.orderId === id)
      if (delivery) {
        delivery.status = 'Concluída'
        delivery.updatedAt = new Date().toISOString()
      }
    }
    if (status === 'Cancelada') {
      const delivery = data.deliveries.find((item) => item.orderId === id)
      if (delivery) delivery.status = 'Cancelada'
    }
  })
}

export function saveClient(input, id = null) {
  return updateData((data) => {
    const client = {
      id: id || createId('cli'),
      name: requiredText(input.name, 'Nome'),
      phone: requiredText(input.phone, 'Telefone'),
      address: requiredText(input.address, 'Endereço'),
    }
    if (data.clients.some((item) => item.phone === client.phone && item.id !== id)) throw new Error('Já existe um cliente com este telefone.')
    if (id) data.clients[data.clients.findIndex((item) => item.id === id)] = client
    else data.clients.unshift(client)
  })
}

export function saveDelivery(input, id = null) {
  return updateData((data) => {
    const order = findById(data.orders, input.orderId, 'Encomenda')
    if (!['Em preparação', 'Em distribuição'].includes(order.status)) throw new Error('A encomenda deve estar em preparação ou em distribuição.')
    if (data.deliveries.some((item) => item.orderId === order.id && item.id !== id)) throw new Error('Esta encomenda já tem uma distribuição atribuída.')
    const delivery = {
      id: id || createId('del'),
      orderId: order.id,
      orderCode: order.code,
      customer: order.customer,
      driver: requiredText(input.driver, 'Entregador'),
      address: requiredText(input.address, 'Endereço'),
      expectedDate: requiredText(input.expectedDate, 'Data prevista'),
      status: id ? findById(data.deliveries, id, 'Distribuição').status : 'Pendente',
      updatedAt: new Date().toISOString(),
    }
    if (id) data.deliveries[data.deliveries.findIndex((item) => item.id === id)] = delivery
    else data.deliveries.unshift(delivery)
  })
}

export function updateDeliveryStatus(id, status) {
  return updateData((data) => {
    const delivery = findById(data.deliveries, id, 'Distribuição')
    if (!deliveryStatuses.includes(status)) throw new Error('Estado de entrega inválido.')
    if (delivery.status === status) throw new Error('A distribuição já se encontra neste estado.')
    const allowed = {
      Pendente: ['Em curso', 'Cancelada'],
      'Em curso': ['Concluída', 'Cancelada'],
      Concluída: [],
      Cancelada: [],
    }
    if (!allowed[delivery.status].includes(status)) {
      throw new Error(`Não é possível alterar uma entrega de "${delivery.status}" para "${status}".`)
    }
    const order = findById(data.orders, delivery.orderId, 'Encomenda')
    if (status === 'Concluída' && order.status !== 'Em distribuição') {
      throw new Error('A encomenda tem de estar em distribuição antes da conclusão.')
    }
    if (status === 'Concluída') {
      for (const item of order.items) {
        if (data.inventory.waterLiters < item.quantity * item.capacity ||
          data.inventory.fullCans[item.capacity] < item.quantity) {
          throw new Error('Stock insuficiente para concluir a entrega.')
        }
      }
    }
    delivery.status = status
    delivery.updatedAt = new Date().toISOString()
    if (status === 'Em curso' && order.status === 'Em preparação') {
      order.status = 'Em distribuição'
      order.history.unshift({ status: order.status, date: new Date().toISOString(), note: `Distribuição atribuída a ${delivery.driver}.` })
    }
    if (status === 'Concluída') {
      for (const item of order.items) {
        data.inventory.fullCans[item.capacity] -= item.quantity
        data.inventory.waterLiters -= item.quantity * item.capacity
      }
      order.status = 'Entregue'
      order.history.unshift({ status: 'Entregue', date: new Date().toISOString(), note: 'Entrega concluída.' })
      addMovement(data, { type: 'Encomenda entregue', liters: -order.items.reduce((sum, item) => sum + item.quantity * item.capacity, 0), fullCans: -order.items.reduce((sum, item) => sum + item.quantity, 0), description: `Encomenda ${order.code} entregue` })
    }
    if (status === 'Cancelada') {
      order.status = 'Cancelada'
      order.history.unshift({ status: 'Cancelada', date: new Date().toISOString(), note: 'Distribuição cancelada.' })
    }
  })
}

export function saveExpense(input, id = null) {
  return updateData((data) => {
    if (!expenseCategories.includes(input.category)) throw new Error('Seleccione uma categoria válida.')
    const expense = {
      id: id || createId('exp'),
      description: requiredText(input.description, 'Descrição'),
      category: input.category,
      amount: positiveNumber(input.amount, 'Valor'),
      date: requiredText(input.date, 'Data'),
    }
    if (id) data.expenses[data.expenses.findIndex((item) => item.id === id)] = expense
    else data.expenses.unshift(expense)
  })
}

export function deleteExpense(id) {
  return updateData((data) => {
    findById(data.expenses, id, 'Despesa')
    data.expenses = data.expenses.filter((item) => item.id !== id)
  })
}
