import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Check, Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { currency, formatKz, localDateValue } from '../../utils/formatters.js'
import {
  capacities,
  expenseCategories,
  getOperationsData,
  getProductAvailability,
  orderStatuses,
  paymentMethods,
  registerStockMovement,
  saveClient,
  saveDelivery,
  saveExpense,
  saveOrder,
  saveProduct,
  saveProduction,
  saveSale,
  subscribeToOperations,
  updateDeliveryStatus,
  updateOrderStatus,
  updateStockSettings,
  deleteExpense,
  deleteProduct,
} from '../../services/operationsService.js'

const today = localDateValue()
const firstDayOfMonth = localDateValue(new Date(new Date().getFullYear(), new Date().getMonth(), 1))

const definitions = {
  produtos: {
    title: 'Produtos',
    description: 'Catálogo de bidões, capacidades e preços de venda.',
    list: 'products',
    fields: [
      { name: 'code', label: 'Código', required: true },
      { name: 'name', label: 'Nome do produto', required: true },
      { name: 'capacity', label: 'Capacidade (L)', type: 'select', options: capacities.map((value) => [value, `${value} L`]), required: true },
      { name: 'price', label: 'Preço (Kz)', type: 'number', min: 1, required: true },
      { name: 'description', label: 'Descrição', type: 'textarea', wide: true },
      { name: 'active', label: 'Produto activo', type: 'checkbox', defaultValue: true },
    ],
    columns: [
      ['code', 'Código'], ['name', 'Produto'], ['capacity', 'Capacidade'], ['price', 'Preço'], ['active', 'Estado'],
    ],
  },
  producao: {
    title: 'Produção',
    description: 'Registe a produção e acompanhe o histórico de enchimento.',
    list: 'production',
    fields: [
      { name: 'date', label: 'Data de produção', type: 'date', required: true },
      { name: 'liters', label: 'Quantidade produzida (L)', type: 'number', min: 1, required: true },
      { name: 'capacity', label: 'Capacidade dos bidões (L)', type: 'select', options: capacities.map((value) => [value, `${value} L`]), required: true, defaultValue: 20 },
      { name: 'filled', label: 'Bidões preenchidos', type: 'number', min: 0, required: true },
      { name: 'responsible', label: 'Responsável', required: true },
      { name: 'notes', label: 'Observações', type: 'textarea', wide: true },
    ],
    columns: [['date', 'Data'], ['liters', 'Produção (L)'], ['filled', 'Bidões'], ['capacity', 'Capacidade'], ['responsible', 'Responsável']],
  },
  clientes: {
    title: 'Clientes',
    description: 'Cadastro, pesquisa e histórico de compras dos clientes.',
    list: 'clients',
    fields: [
      { name: 'name', label: 'Nome completo', required: true },
      { name: 'phone', label: 'Telefone', required: true },
      { name: 'address', label: 'Endereço', type: 'textarea', wide: true, required: true },
    ],
    columns: [['name', 'Cliente'], ['phone', 'Telefone'], ['address', 'Endereço']],
  },
  despesas: {
    title: 'Despesas',
    description: 'Registe e acompanhe os custos operacionais.',
    list: 'expenses',
    fields: [
      { name: 'description', label: 'Descrição', required: true },
      { name: 'category', label: 'Categoria', type: 'select', options: expenseCategories, required: true },
      { name: 'amount', label: 'Valor (Kz)', type: 'number', min: 1, required: true },
      { name: 'date', label: 'Data', type: 'date', required: true },
    ],
    columns: [['date', 'Data'], ['description', 'Descrição'], ['category', 'Categoria'], ['amount', 'Valor']],
  },
}

const titles = {
  stock: 'Stock',
  vendas: 'Vendas',
  encomendas: 'Encomendas',
  distribuicao: 'Distribuição',
  relatorios: 'Relatórios',
}
const nextOrderStatuses = {
  Pendente: ['Confirmada', 'Cancelada'],
  Confirmada: ['Em preparação', 'Cancelada'],
  'Em preparação': ['Em distribuição', 'Cancelada'],
  'Em distribuição': ['Entregue', 'Cancelada'],
  Entregue: [],
  Cancelada: [],
}

function blankForm(fields) {
  return Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? (field.type === 'checkbox' ? false : '')]))
}

function dateLabel(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pt-AO').format(new Date(`${value.slice(0, 10)}T00:00:00`))
}

function formatCell(key, value) {
  if (key === 'price' || key === 'amount') return formatKz(value)
  if (key === 'capacity') return `${value} L`
  if (key === 'liters') return `${currency.format(value)} L`
  if (key === 'filled') return currency.format(value)
  if (key === 'active') return value ? 'Activo' : 'Inactivo'
  if (key === 'date' || key === 'expectedDate') return dateLabel(value)
  return value || '—'
}

function Field({ field, value, onChange }) {
  const common = {
    id: `field-${field.name}`,
    name: field.name,
    required: field.required,
    value: field.type === 'checkbox' ? undefined : value,
    checked: field.type === 'checkbox' ? Boolean(value) : undefined,
    min: field.min,
    type: field.type === 'checkbox' ? 'checkbox' : field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text',
    onChange: (event) => onChange(field.name, field.type === 'checkbox' ? event.target.checked : event.target.value),
  }
  return (
    <label className={`form-field${field.wide ? ' form-field--wide' : ''}${field.type === 'checkbox' ? ' form-field--check' : ''}`} htmlFor={common.id}>
      {field.type === 'checkbox' ? <input {...common} /> : null}
      <span>{field.label}</span>
      {field.type === 'select' ? (
        <select {...common}>
          <option value="">Seleccione</option>
          {field.options.map((option) => {
            const [optionValue, optionLabel] = Array.isArray(option) ? option : [option, option]
            return <option key={optionValue} value={optionValue}>{optionLabel}</option>
          })}
        </select>
      ) : field.type === 'textarea' ? <textarea {...common} rows="3" /> : field.type !== 'checkbox' ? <input {...common} /> : null}
    </label>
  )
}

function LineItems({ data, items, onChange }) {
  const products = data.products.filter((product) => product.active)
  return (
    <div className="line-items">
      <div className="line-items-heading"><span>Produtos</span><button type="button" className="inline-action" onClick={() => onChange([...items, { productId: '', quantity: '1' }])}><Plus size={14} /> Adicionar produto</button></div>
      {items.map((item, index) => {
        const product = products.find((entry) => entry.id === item.productId)
        return (
          <div className="line-item-row" key={`line-${index}`}>
            <label className="form-field"><span>Produto</span><select required value={item.productId} onChange={(event) => onChange(items.map((entry, row) => row === index ? { ...entry, productId: event.target.value } : entry))}><option value="">Seleccione um produto</option>{products.map((entry) => <option value={entry.id} key={entry.id}>{entry.name} · {formatKz(entry.price)}</option>)}</select></label>
            <label className="form-field"><span>Quantidade</span><input type="number" min="1" required value={item.quantity} onChange={(event) => onChange(items.map((entry, row) => row === index ? { ...entry, quantity: event.target.value } : entry))} /></label>
            <div className="line-item-total"><span>Subtotal</span><strong>{formatKz((Number(item.quantity) || 0) * (product?.price || 0))}</strong></div>
            {items.length > 1 && <button className="icon-button row-remove" type="button" aria-label="Remover produto" onClick={() => onChange(items.filter((_, row) => row !== index))}><X size={15} /></button>}
          </div>
        )
      })}
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="module-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading"><div><h2 id="modal-title">{title}</h2><p>Os campos obrigatórios estão assinalados no formulário.</p></div><button className="icon-button" aria-label="Fechar" onClick={onClose}><X size={19} /></button></div>
        {children}
      </section>
    </div>
  )
}

function GenericModule({ module, data, refresh, notify }) {
  const definition = definitions[module]
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [saving, setSaving] = useState(false)
  const records = data[definition.list]
  const filtered = records.filter((record) => JSON.stringify(record).toLowerCase().includes(search.toLowerCase()))

  function openForm(record = null) {
    const values = record ? Object.fromEntries(definition.fields.map((field) => [field.name, record[field.name] ?? ''])) : blankForm(definition.fields)
    if (!record) {
      if (values.date !== undefined) values.date = today
      if (module === 'producao') values.capacity = '20'
      if (module === 'produtos') values.capacity = '20'
    }
    setForm({ id: record?.id || null, values })
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      if (module === 'produtos') saveProduct(form.values, form.id)
      if (module === 'producao') saveProduction(form.values)
      if (module === 'clientes') saveClient(form.values, form.id)
      if (module === 'despesas') saveExpense(form.values, form.id)
      refresh()
      setForm(null)
      const singular = { Produtos: 'Produto', Produção: 'Registo de produção', Clientes: 'Cliente', Despesas: 'Despesa' }[definition.title]
      notify(`${singular} ${form.id ? 'actualizado' : 'registado'} com sucesso.`, 'success')
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  function remove(record) {
    if (!window.confirm(`Tem a certeza de que pretende eliminar ${record.name || record.description}?`)) return
    try {
      if (module === 'produtos') deleteProduct(record.id)
      if (module === 'despesas') deleteExpense(record.id)
      refresh()
      notify('Registo eliminado com sucesso.', 'success')
    } catch (error) {
      notify(error.message, 'error')
    }
  }

  const clientSales = (client) => [
    ...data.sales.filter((sale) => sale.clientId === client.id ||
      (!sale.clientId && sale.customer.toLowerCase() === client.name.toLowerCase())),
    ...data.orders.filter((order) => order.status === 'Entregue' && (order.clientId === client.id ||
      (!order.clientId && order.customer.toLowerCase() === client.name.toLowerCase()))),
  ]
  const productionLiters = records.reduce((sum, item) => sum + (item.liters || 0), 0)
  const expenseTotal = records.reduce((sum, item) => sum + (item.amount || 0), 0)
  const lowStockProducts = module === 'produtos' ? data.products.filter((product) => product.active &&
    getProductAvailability(product.id) <= Number(data.settings.stock.minimumByCapacity[product.capacity] || 0)) : []

  return (
    <>
      {module === 'producao' && <div className="module-stats"><Stat label="Registos de produção" value={records.length} /><Stat label="Total produzido" value={`${currency.format(productionLiters)} L`} /><Stat label="Produção hoje" value={`${currency.format(records.filter((item) => item.date === today).reduce((sum, item) => sum + item.liters, 0))} L`} /></div>}
      {module === 'despesas' && <div className="module-stats"><Stat label="Despesas registadas" value={records.length} /><Stat label="Total registado" value={formatKz(expenseTotal)} /></div>}
      {module === 'produtos' && <>
        <div className="module-stats"><Stat label="Produtos no catálogo" value={records.length} /><Stat label="Produtos activos" value={records.filter((item) => item.active).length} /><Stat label="Capacidades disponíveis" value={capacities.map((size) => `${size}L`).join(' · ')} /><Stat label="Produtos abaixo do mínimo" value={lowStockProducts.length} alert={lowStockProducts.length > 0} /></div>
        {data.settings.stock.lowStockAlerts && lowStockProducts.length > 0 && <div className="inline-alert"><ArrowDownLeft size={17} /> {data.settings.stock.inventoryControl === 'advisory' ? `Stock baixo em ${lowStockProducts.length} produto(s).` : `Stock baixo: ${lowStockProducts.map((product) => `${product.name} (${getProductAvailability(product.id)} / ${data.settings.stock.minimumByCapacity[product.capacity]})`).join(', ')}.`}</div>}
      </>}
      <section className="panel module-panel">
        <div className="module-toolbar">
          <label className="module-search"><Search size={16} /><input placeholder={`Pesquisar ${definition.title.toLowerCase()}...`} value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <button className="primary-button" onClick={() => openForm()}><Plus size={16} /> {module === 'producao' ? 'Registar produção' : module === 'clientes' ? 'Adicionar cliente' : module === 'despesas' ? 'Registar despesa' : 'Adicionar produto'}</button>
        </div>
        <div className="table-scroll">
          <table className="module-table"><thead><tr>{definition.columns.map(([key, label]) => <th key={key}>{label.toUpperCase()}</th>)}{module === 'clientes' && <th>COMPRAS</th>}<th>ACÇÕES</th></tr></thead>
            <tbody>{filtered.map((record) => <tr key={record.id}>{definition.columns.map(([key]) => <td key={key}>{formatCell(key, record[key])}</td>)}{module === 'clientes' && <td>{formatKz(clientSales(record).reduce((sum, sale) => sum + sale.total, 0))} <small>{clientSales(record).length} compra(s)</small></td>}
              <td><div className="row-actions"><button className="icon-button" aria-label="Consultar" title="Consultar" onClick={() => setViewing(record)}><Eye size={15} /></button>{['produtos', 'clientes', 'despesas'].includes(module) && <button className="icon-button" aria-label="Editar" title="Editar" onClick={() => openForm(record)}><Pencil size={15} /></button>}{['produtos', 'despesas'].includes(module) && <button className="icon-button danger-action" aria-label="Eliminar" title="Eliminar" onClick={() => remove(record)}><Trash2 size={15} /></button>}</div></td>
            </tr>)}
            {!filtered.length && <tr><td className="empty-orders" colSpan={definition.columns.length + (module === 'clientes' ? 2 : 1)}>Ainda não existem registos. Utilize o botão acima para começar.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {form && <Modal title={`${form.id ? 'Editar' : 'Novo registo'} · ${definition.title}`} onClose={() => setForm(null)}><form className="module-form" onSubmit={submit}><div className="form-grid">{definition.fields.map((field) => <Field key={field.name} field={field} value={form.values[field.name]} onChange={(key, value) => setForm({ ...form, values: { ...form.values, [key]: value } })} />)}</div><div className="form-actions"><button type="button" className="subtle-button" onClick={() => setForm(null)}>Cancelar</button><button className="primary-button" disabled={saving}><Check size={15} /> Guardar</button></div></form></Modal>}
      {viewing && <Modal title={module === 'clientes' ? viewing.name : module === 'produtos' ? viewing.name : module === 'despesas' ? viewing.description : `Produção · ${dateLabel(viewing.date)}`} onClose={() => setViewing(null)}>
        <div className="detail-grid">{definition.fields.map((field) => <div className="detail-item" key={field.name}><span>{field.label}</span><strong>{field.type === 'checkbox' ? (viewing[field.name] ? 'Activo' : 'Inactivo') : formatCell(field.name, viewing[field.name])}</strong></div>)}</div>
        {module === 'clientes' && <>
          <div className="client-purchase-total"><span>Total de compras</span><strong>{formatKz(clientSales(viewing).reduce((sum, purchase) => sum + purchase.total, 0))}</strong></div>
          <div className="detail-history"><h3>Histórico de compras</h3>{clientSales(viewing).length ? clientSales(viewing).map((sale) => <p key={sale.id}>{dateLabel(sale.date)} · {sale.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')} · <strong>{formatKz(sale.total)}</strong></p>) : <p>Ainda não existem compras para este cliente.</p>}</div>
        </>}
      </Modal>}
    </>
  )
}

function Stat({ label, value, alert = false }) {
  return <div className={`module-stat${alert ? ' module-stat--alert' : ''}`}><span>{label}</span><strong>{value}</strong></div>
}

function StockModule({ data, refresh, notify }) {
  const [movement, setMovement] = useState({ direction: 'in', liters: '', capacity: '20', fullCans: '', emptyCans: '', description: '' })
  const [minimum, setMinimum] = useState(data.inventory.minWaterLiters)
  const [saving, setSaving] = useState(false)
  const submitMovement = (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      registerStockMovement(movement)
      setMovement({ ...movement, liters: '', fullCans: '', emptyCans: '', description: '' })
      refresh()
      notify('Movimento de stock registado.', 'success')
    } catch (error) { notify(error.message, 'error') } finally { setSaving(false) }
  }
  const submitMinimum = (event) => {
    event.preventDefault()
    try {
      updateStockSettings({ minWaterLiters: minimum })
      refresh()
      notify('Stock mínimo actualizado.', 'success')
    } catch (error) { notify(error.message, 'error') }
  }
  const low = data.inventory.waterLiters <= data.inventory.minWaterLiters
  return <>
    <div className="module-stats"><Stat label="Água disponível" value={`${currency.format(data.inventory.waterLiters)} L`} alert={low} /><Stat label="Bidões vazios" value={currency.format(data.inventory.emptyCans)} />{capacities.map((capacity) => <Stat key={capacity} label={`Bidões cheios · ${capacity} L`} value={currency.format(data.inventory.fullCans[capacity])} />)}</div>
    {low && <div className="inline-alert"><ArrowDownLeft size={17} /> Stock de água baixo. O nível actual está no limite mínimo ou abaixo dele.</div>}
    <div className="stock-layout">
      <section className="panel stock-form-panel"><div className="panel-heading"><div><h2>Registar movimento</h2><p>Entradas e saídas actualizam o inventário partilhado.</p></div></div>
        <form className="module-form" onSubmit={submitMovement}><div className="form-grid">
          <label className="form-field"><span>Tipo de movimento</span><select value={movement.direction} onChange={(event) => setMovement({ ...movement, direction: event.target.value })}><option value="in">Entrada</option><option value="out">Saída</option></select></label>
          <label className="form-field"><span>Água (L)</span><input type="number" min="0" value={movement.liters} onChange={(event) => setMovement({ ...movement, liters: event.target.value })} /></label>
          <label className="form-field"><span>Capacidade dos bidões</span><select value={movement.capacity} onChange={(event) => setMovement({ ...movement, capacity: event.target.value })}>{capacities.map((size) => <option key={size} value={size}>{size} L</option>)}</select></label>
          <label className="form-field"><span>Bidões cheios</span><input type="number" min="0" value={movement.fullCans} onChange={(event) => setMovement({ ...movement, fullCans: event.target.value })} /></label>
          <label className="form-field"><span>Bidões vazios</span><input type="number" min="0" value={movement.emptyCans} onChange={(event) => setMovement({ ...movement, emptyCans: event.target.value })} /></label>
          <label className="form-field form-field--wide"><span>Motivo / observação</span><input required value={movement.description} onChange={(event) => setMovement({ ...movement, description: event.target.value })} /></label>
        </div><div className="form-actions"><button className="primary-button" disabled={saving}><ArrowUpRight size={15} /> Registar movimento</button></div></form>
      </section>
      <section className="panel stock-minimum-panel"><div className="panel-heading"><div><h2>Alerta de stock mínimo</h2><p>Defina o nível para alertas de água.</p></div></div><form className="minimum-form" onSubmit={submitMinimum}><label className="form-field"><span>Stock mínimo (litros)</span><input type="number" min="0" required value={minimum} onChange={(event) => setMinimum(event.target.value)} /></label><button className="subtle-button">Actualizar limite</button></form></section>
    </div>
    <section className="panel module-panel"><div className="panel-heading"><div><h2>Histórico de movimentos</h2><p>Movimentos de produção, vendas, encomendas e ajustes.</p></div></div><MovementTable movements={data.movements} /></section>
  </>
}

function MovementTable({ movements }) {
  return <div className="table-scroll"><table className="module-table"><thead><tr><th>DATA</th><th>MOVIMENTO</th><th>DESCRIÇÃO</th><th>ÁGUA</th><th>BIDÕES</th></tr></thead><tbody>{movements.map((item) => <tr key={item.id}><td>{new Intl.DateTimeFormat('pt-AO', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.date))}</td><td>{item.type}</td><td>{item.description}</td><td>{item.liters > 0 ? '+' : ''}{currency.format(item.liters || 0)} L</td><td>{item.fullCans > 0 ? '+' : ''}{item.fullCans || 0}{item.capacity ? ` · ${item.capacity} L` : ''}</td></tr>)}{!movements.length && <tr><td className="empty-orders" colSpan="5">Ainda não existem movimentos de stock.</td></tr>}</tbody></table></div>
}

function SalesModule({ data, refresh, notify }) {
  const [form, setForm] = useState({ customer: '', payment: paymentMethods[0], date: today })
  const [items, setItems] = useState([{ productId: '', quantity: '1' }])
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const filtered = data.sales.filter((sale) => `${sale.customer} ${sale.id} ${sale.payment}`.toLowerCase().includes(search.toLowerCase()))
  const total = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (data.products.find((product) => product.id === item.productId)?.price || 0), 0)
  const submit = (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      saveSale({ ...form, items })
      setForm({ customer: '', payment: paymentMethods[0], date: today })
      setItems([{ productId: '', quantity: '1' }])
      refresh()
      notify('Venda registada e stock actualizado.', 'success')
    } catch (error) { notify(error.message, 'error') } finally { setSaving(false) }
  }
  return <>
    <div className="module-stats"><Stat label="Vendas registadas" value={data.sales.length} /><Stat label="Receita total" value={formatKz(data.sales.reduce((sum, sale) => sum + sale.total, 0))} /><Stat label="Vendas hoje" value={data.sales.filter((sale) => sale.date === today).length} /></div>
    <section className="panel sale-form-panel"><div className="panel-heading"><div><h2>Nova venda presencial</h2><p>O stock é validado e actualizado ao guardar.</p></div></div>
      <form className="module-form" onSubmit={submit}><div className="form-grid">
        <label className="form-field"><span>Cliente</span><input list="client-options" required value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })} placeholder="Nome do cliente" /><datalist id="client-options">{data.clients.map((client) => <option key={client.id} value={client.name} />)}</datalist></label>
        <label className="form-field"><span>Data</span><input type="date" required value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>
        <label className="form-field"><span>Forma de pagamento</span><select value={form.payment} onChange={(event) => setForm({ ...form, payment: event.target.value })}>{paymentMethods.map((method) => <option key={method}>{method}</option>)}</select></label>
      </div>
        <LineItems data={data} items={items} onChange={setItems} />
        <div className="sale-total"><span>Total da venda</span><strong>{formatKz(total)}</strong></div>
        <div className="form-actions"><button className="primary-button" disabled={saving || !data.products.some((product) => product.active)}><Check size={15} /> Registar venda</button></div>
      </form>
    </section>
    <section className="panel module-panel"><div className="module-toolbar"><div><h2>Histórico de vendas</h2><p>Vendas presenciais registadas.</p></div><label className="module-search"><Search size={16} /><input placeholder="Pesquisar vendas..." value={search} onChange={(event) => setSearch(event.target.value)} /></label></div><SalesTable sales={filtered} /></section>
  </>
}

function SalesTable({ sales }) {
  return <div className="table-scroll"><table className="module-table"><thead><tr><th>DATA</th><th>REFERÊNCIA</th><th>CLIENTE</th><th>PRODUTOS</th><th>PAGAMENTO</th><th>TOTAL</th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id}><td>{dateLabel(sale.date)}</td><td>{sale.id}</td><td>{sale.customer}</td><td>{sale.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</td><td>{sale.payment}</td><td><strong>{formatKz(sale.total)}</strong></td></tr>)}{!sales.length && <tr><td className="empty-orders" colSpan="6">Ainda não existem vendas.</td></tr>}</tbody></table></div>
}

function OrdersModule({ data, refresh, notify }) {
  const [form, setForm] = useState({ code: '', customer: '', phone: '', address: '', date: today })
  const [items, setItems] = useState([{ productId: '', quantity: '1' }])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Todas')
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const filtered = data.orders.filter((order) => `${order.code} ${order.customer}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'Todas' || order.status === statusFilter))
  const submit = (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      saveOrder({ ...form, items })
      setForm({ code: '', customer: '', phone: '', address: '', date: today })
      setItems([{ productId: '', quantity: '1' }])
      refresh()
      notify('Encomenda criada com sucesso.', 'success')
    } catch (error) { notify(error.message, 'error') } finally { setSaving(false) }
  }
  const setStatus = (order, status) => {
    try {
      updateOrderStatus(order.id, status)
      refresh()
      setSelected(null)
      notify(`Encomenda ${order.code}: estado actualizado para ${status}.`, 'success')
    } catch (error) { notify(error.message, 'error') }
  }
  return <>
    <section className="panel order-form-panel"><div className="panel-heading"><div><h2>Registar encomenda</h2><p>A confirmação reserva o stock disponível, sem duplicar reservas.</p></div></div>
      <form className="module-form" onSubmit={submit}><div className="form-grid">
        <label className="form-field"><span>Código da encomenda</span><input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></label>
        <label className="form-field"><span>Cliente</span><input list="order-client-options" required value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })} /><datalist id="order-client-options">{data.clients.map((client) => <option key={client.id} value={client.name} />)}</datalist></label>
        <label className="form-field"><span>Telefone</span><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
        <label className="form-field"><span>Data</span><input type="date" required value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>
        <label className="form-field form-field--wide"><span>Endereço de entrega</span><input required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
      </div><LineItems data={data} items={items} onChange={setItems} /><div className="form-actions"><button className="primary-button" disabled={saving}><Plus size={15} /> Criar encomenda</button></div></form>
    </section>
    <section className="panel module-panel"><div className="module-toolbar"><div><h2>Encomendas</h2><p>{data.orders.length} encomenda(s) · histórico de estados incluído.</p></div><div className="orders-toolbar"><label className="module-search"><Search size={16} /><input placeholder="Código ou cliente..." value={search} onChange={(event) => setSearch(event.target.value)} /></label><select aria-label="Filtrar por estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>Todas</option>{orderStatuses.map((status) => <option key={status}>{status}</option>)}</select></div></div>
      <div className="table-scroll"><table className="module-table"><thead><tr><th>CÓDIGO</th><th>CLIENTE</th><th>DATA</th><th>PRODUTOS</th><th>SUBTOTAL</th><th>ENTREGA</th><th>TOTAL</th><th>ESTADO</th><th>DETALHES</th></tr></thead><tbody>{filtered.map((order) => <tr key={order.id}><td><strong>{order.code}</strong></td><td>{order.customer}</td><td>{dateLabel(order.date)}</td><td>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</td><td>{formatKz(order.subtotal ?? order.total - (order.deliveryFee || 0))}</td><td>{formatKz(order.deliveryFee || 0)}</td><td>{formatKz(order.total)}</td><td><span className={`status-chip status-chip--${order.status === 'Entregue' ? 'good' : order.status === 'Cancelada' ? 'bad' : 'waiting'}`}>{order.status}</span></td><td><button className="subtle-button" onClick={() => setSelected(order)}>Ver detalhes <ArrowUpRight size={13} /></button></td></tr>)}{!filtered.length && <tr><td className="empty-orders" colSpan="9">Nenhuma encomenda corresponde aos filtros.</td></tr>}</tbody></table></div>
    </section>
    {selected && <Modal title={`Encomenda ${selected.code}`} onClose={() => setSelected(null)}><div className="detail-grid"><div className="detail-item"><span>Cliente</span><strong>{selected.customer}</strong></div><div className="detail-item"><span>Telefone</span><strong>{selected.phone || '—'}</strong></div><div className="detail-item"><span>Endereço</span><strong>{selected.address}</strong></div><div className="detail-item"><span>Município / bairro</span><strong>{[selected.municipality, selected.neighborhood].filter(Boolean).join(' · ') || '—'}</strong></div><div className="detail-item"><span>Ponto de referência</span><strong>{selected.reference || '—'}</strong></div><div className="detail-item"><span>Pagamento</span><strong>{selected.payment || '—'}</strong></div><div className="detail-item"><span>Estado actual</span><strong>{selected.status}</strong></div></div><h3 className="detail-section-title">Produtos</h3><ul className="detail-product-list">{selected.items.map((item, index) => <li key={`${item.productId}-${index}`}>{item.quantity} × {item.name} <strong>{formatKz(item.quantity * item.unitPrice)}</strong></li>)}</ul><div className="order-financial-summary"><p><span>Subtotal dos produtos</span><strong>{formatKz(selected.subtotal ?? selected.total - (selected.deliveryFee || 0))}</strong></p><p><span>Taxa de entrega</span><strong>{formatKz(selected.deliveryFee || 0)}</strong></p><p><span>Total da encomenda</span><strong>{formatKz(selected.total)}</strong></p></div><h3 className="detail-section-title">Histórico de alterações</h3><div className="history-list">{selected.history.map((item, index) => <p key={`${item.status}-${index}`}><span className="history-dot" /><span><strong>{item.status}</strong><small>{new Date(item.date).toLocaleString('pt-AO')} · {item.note}</small></span></p>)}</div><div className="form-actions"><label className="form-field order-status-control"><span>Actualizar estado</span><select value="" onChange={(event) => event.target.value && setStatus(selected, event.target.value)}><option value="">Seleccione próximo estado</option>{nextOrderStatuses[selected.status].map((status) => <option key={status}>{status}</option>)}</select></label></div></Modal>}
  </>
}

function DistributionModule({ data, refresh, notify }) {
  const [form, setForm] = useState({ orderId: '', driver: '', address: '', expectedDate: today })
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const availableOrders = data.orders.filter((order) => ['Em preparação', 'Em distribuição'].includes(order.status) && !data.deliveries.some((delivery) => delivery.orderId === order.id))
  const submit = (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      saveDelivery(form, editing)
      setForm({ orderId: '', driver: '', address: '', expectedDate: today })
      setEditing(null)
      refresh()
      notify('Atribuição de distribuição guardada.', 'success')
    } catch (error) { notify(error.message, 'error') } finally { setSaving(false) }
  }
  const changeStatus = (delivery, status) => {
    try {
      updateDeliveryStatus(delivery.id, status)
      refresh()
      notify(`Entrega ${delivery.orderCode}: estado actualizado.`, 'success')
    } catch (error) { notify(error.message, 'error') }
  }
  return <>
    <section className="panel delivery-form-panel"><div className="panel-heading"><div><h2>Atribuir entrega</h2><p>Seleccione uma encomenda em preparação ou em distribuição e indique o responsável.</p></div></div>
      <form className="module-form" onSubmit={submit}><div className="form-grid">
        <label className="form-field"><span>Encomenda</span><select required value={form.orderId} disabled={Boolean(editing)} onChange={(event) => { const order = data.orders.find((item) => item.id === event.target.value); setForm({ ...form, orderId: event.target.value, address: order?.address || '' }) }}><option value="">Seleccione</option>{availableOrders.map((order) => <option key={order.id} value={order.id}>{order.code} · {order.customer}</option>)}{editing && <option value={editing}>{data.orders.find((order) => order.id === editing)?.code}</option>}</select></label>
        <label className="form-field"><span>Entregador</span><input required value={form.driver} onChange={(event) => setForm({ ...form, driver: event.target.value })} /></label>
        <label className="form-field"><span>Data prevista</span><input type="date" required value={form.expectedDate} onChange={(event) => setForm({ ...form, expectedDate: event.target.value })} /></label>
        <label className="form-field form-field--wide"><span>Endereço de entrega</span><input required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
      </div><div className="form-actions">{editing && <button type="button" className="subtle-button" onClick={() => { setEditing(null); setForm({ orderId: '', driver: '', address: '', expectedDate: today }) }}>Cancelar edição</button>}<button className="primary-button" disabled={saving || (!editing && !availableOrders.length)}><Plus size={15} /> {editing ? 'Guardar alterações' : 'Atribuir entrega'}</button></div></form>
    </section>
    <section className="panel module-panel"><div className="panel-heading"><div><h2>Entregas e distribuição</h2><p>Actualizar o estado da entrega também sincroniza a encomenda.</p></div></div><div className="table-scroll"><table className="module-table"><thead><tr><th>ENCOMENDA</th><th>CLIENTE</th><th>ENTREGADOR</th><th>ENDEREÇO</th><th>DATA PREVISTA</th><th>ESTADO</th><th>ACÇÕES</th></tr></thead><tbody>{data.deliveries.map((delivery) => <tr key={delivery.id}><td>{delivery.orderCode}</td><td>{delivery.customer}</td><td>{delivery.driver}</td><td>{delivery.address}</td><td>{dateLabel(delivery.expectedDate)}</td><td><span className="status-chip status-chip--waiting">{delivery.status}</span></td><td><div className="row-actions">{!['Concluída', 'Cancelada'].includes(delivery.status) && <><button className="icon-button" aria-label="Editar distribuição" title="Editar distribuição" onClick={() => { setEditing(delivery.id); setForm({ orderId: delivery.orderId, driver: delivery.driver, address: delivery.address, expectedDate: delivery.expectedDate }) }}><Pencil size={15} /></button><select aria-label={`Estado da entrega ${delivery.orderCode}`} value="" onChange={(event) => event.target.value && changeStatus(delivery, event.target.value)}><option value="">Estado</option>{({ Pendente: ['Em curso', 'Cancelada'], 'Em curso': ['Concluída', 'Cancelada'] })[delivery.status].map((status) => <option key={status}>{status}</option>)}</select></>}</div></td></tr>)}{!data.deliveries.length && <tr><td className="empty-orders" colSpan="7">Ainda não existem entregas atribuídas. As encomendas têm de estar em preparação.</td></tr>}</tbody></table></div></section>
  </>
}

function ReportsModule({ data }) {
  const [from, setFrom] = useState(firstDayOfMonth)
  const [to, setTo] = useState(today)
  const inRange = (record) => record.date >= from && record.date <= to
  const sales = [
    ...data.sales,
    ...data.orders.filter((order) => order.status === 'Entregue'),
  ].filter(inRange)
  const production = data.production.filter(inRange)
  const expenses = data.expenses.filter(inRange)
  const revenue = sales.reduce((sum, sale) => sum + sale.total, 0)
  const costs = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const totals = new Map()
  for (const sale of sales) for (const item of sale.items) totals.set(item.name, (totals.get(item.name) || 0) + item.quantity)
  const bestSellers = [...totals.entries()].sort((a, b) => b[1] - a[1])
  return <>
    <section className="panel report-filter"><div><h2>Período do relatório</h2><p>Os indicadores são calculados a partir dos registos operacionais.</p></div><div className="report-dates"><label className="form-field"><span>De</span><input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label><label className="form-field"><span>Até</span><input type="date" value={to} min={from} max={today} onChange={(event) => setTo(event.target.value)} /></label></div></section>
    <div className="module-stats"><Stat label="Receita no período" value={formatKz(revenue)} /><Stat label="Despesas no período" value={formatKz(costs)} /><Stat label="Resultado operacional estimado" value={formatKz(revenue - costs)} alert={revenue - costs < 0} /><Stat label="Vendas registadas" value={sales.length} /></div>
    <div className="report-grid">
      <section className="panel module-panel"><div className="panel-heading"><div><h2>Vendas diárias</h2><p>Receita por data no período seleccionado.</p></div></div><ReportTable rows={groupByDate(sales, (sale) => sale.total)} empty="Sem vendas neste período." money /></section>
      <section className="panel module-panel"><div className="panel-heading"><div><h2>Vendas mensais</h2><p>Receita agrupada por mês no período seleccionado.</p></div></div><ReportTable rows={groupByMonth(sales)} empty="Sem vendas neste período." money /></section>
      <section className="panel module-panel"><div className="panel-heading"><div><h2>Produtos mais vendidos</h2><p>Unidades vendidas no período.</p></div></div><div className="simple-report-list">{bestSellers.map(([name, count]) => <p key={name}><span>{name}</span><strong>{count} bidão(ões)</strong></p>)}{!bestSellers.length && <p className="empty-orders">Sem vendas para calcular.</p>}</div></section>
      <section className="panel module-panel"><div className="panel-heading"><div><h2>Produção</h2><p>Litros produzidos por data no período.</p></div></div><ReportTable rows={groupByDate(production, (item) => item.liters)} empty="Sem produção neste período." /></section>
      <section className="panel module-panel"><div className="panel-heading"><div><h2>Despesas por categoria</h2><p>Custos operacionais no período.</p></div></div><CategoryReportTable rows={groupByCategory(expenses)} empty="Sem despesas neste período." /></section>
    </div>
    <section className="panel report-stock"><div className="panel-heading"><div><h2>Posição actual do stock</h2><p>Inventário ao momento do relatório.</p></div></div><div className="stock-report-items"><span>Água disponível <strong>{currency.format(data.inventory.waterLiters)} L</strong></span>{capacities.map((size) => <span key={size}>Bidões {size} L <strong>{data.inventory.fullCans[size]}</strong></span>)}<span>Bidões vazios <strong>{data.inventory.emptyCans}</strong></span></div></section>
  </>
}

function groupByDate(records, amount) {
  const grouped = new Map()
  for (const record of records) {
    const current = grouped.get(record.date) || { date: record.date, amount: 0 }
    current.amount += amount(record)
    grouped.set(record.date, current)
  }
  return [...grouped.values()].sort((a, b) => b.date.localeCompare(a.date))
}

function groupByMonth(records) {
  const grouped = new Map()
  for (const record of records) {
    const month = record.date.slice(0, 7)
    grouped.set(month, (grouped.get(month) || 0) + record.total)
  }
  return [...grouped].sort(([a], [b]) => b.localeCompare(a)).map(([date, amount]) => ({ date, amount }))
}

function groupByCategory(records) {
  const grouped = new Map()
  for (const record of records) grouped.set(record.category, (grouped.get(record.category) || 0) + record.amount)
  return [...grouped].sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount }))
}

function ReportTable({ rows, empty, money = false }) {
  return <div className="table-scroll"><table className="module-table"><thead><tr><th>{rows.some((row) => row.date?.length === 7) ? 'MÊS' : 'DATA'}</th><th>VALOR</th></tr></thead><tbody>{rows.map((row) => <tr key={row.date}><td>{row.date.length === 7 ? new Intl.DateTimeFormat('pt-AO', { month: 'long', year: 'numeric' }).format(new Date(`${row.date}-01T00:00:00`)) : dateLabel(row.date)}</td><td>{money ? formatKz(row.amount) : `${currency.format(row.amount)} L`}</td></tr>)}{!rows.length && <tr><td className="empty-orders" colSpan="2">{empty}</td></tr>}</tbody></table></div>
}

function CategoryReportTable({ rows, empty }) {
  return <div className="table-scroll"><table className="module-table"><thead><tr><th>CATEGORIA</th><th>VALOR</th></tr></thead><tbody>{rows.map((row) => <tr key={row.category}><td>{row.category}</td><td>{formatKz(row.amount)}</td></tr>)}{!rows.length && <tr><td className="empty-orders" colSpan="2">{empty}</td></tr>}</tbody></table></div>
}

export default function AdminModulePage() {
  const { module } = useParams()
  const [loadState, setLoadState] = useState(() => {
    try {
      return { data: getOperationsData(), error: '' }
    } catch (error) {
      return { data: null, error: `Não foi possível carregar os dados locais: ${error.message}` }
    }
  })
  const [notice, setNotice] = useState(null)
  const definition = definitions[module]
  const title = definition?.title || titles[module] || ''

  const refresh = useCallback(() => {
    try {
      setLoadState({ data: getOperationsData(), error: '' })
    } catch (error) {
      setLoadState((current) => ({ data: current.data, error: `Não foi possível carregar os dados locais: ${error.message}` }))
    }
  }, [])
  useEffect(() => subscribeToOperations(refresh), [refresh])
  const { data, error: loadError } = loadState
  const notify = (message, type) => {
    setNotice({ message, type })
    window.setTimeout(() => setNotice(null), 5000)
  }

  if (!title) return <section className="panel module-panel"><div className="empty-module"><h1>Módulo não encontrado</h1><p>Seleccione um módulo através da navegação.</p></div></section>

  return <div className="admin-module-page">
    <section className="page-heading"><div><div className="eyebrow">PAINEL ADMINISTRATIVO <span /></div><h1>{title}</h1><p>{definition?.description || moduleDescriptions[module]}</p></div></section>
    {notice && <div className={`module-notice module-notice--${notice.type}`} role="status">{notice.type === 'success' ? <Check size={16} /> : <X size={16} />}{notice.message}<button className="icon-button" aria-label="Fechar mensagem" onClick={() => setNotice(null)}><X size={15} /></button></div>}
    {loadError && <div className="module-notice module-notice--error" role="alert">{loadError}<button className="subtle-button" onClick={refresh}>Tentar novamente</button></div>}
    {data && <>
      {definition && <GenericModule key={module} module={module} data={data} refresh={refresh} notify={notify} />}
      {module === 'stock' && <StockModule key={data.inventory.minWaterLiters} data={data} refresh={refresh} notify={notify} />}
      {module === 'vendas' && <SalesModule data={data} refresh={refresh} notify={notify} />}
      {module === 'encomendas' && <OrdersModule data={data} refresh={refresh} notify={notify} />}
      {module === 'distribuicao' && <DistributionModule data={data} refresh={refresh} notify={notify} />}
      {module === 'relatorios' && <ReportsModule data={data} />}
    </>}
  </div>
}

const moduleDescriptions = {
  stock: 'Água, bidões cheios e vazios, entradas, saídas e alertas de stock.',
  vendas: 'Registe vendas presenciais e acompanhe a receita.',
  encomendas: 'Pesquise encomendas, actualize estados e consulte o histórico.',
  distribuicao: 'Atribua entregadores e sincronize o estado da entrega.',
  relatorios: 'Vendas, produtos, produção, stock e resultado operacional por período.',
}
