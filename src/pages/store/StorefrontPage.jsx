import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, Droplets, MapPin, Minus, PackageCheck,
  Phone, Plus, ShoppingBag, ShoppingCart, ShieldCheck, Sparkles, Trash2, Truck, Waves,
} from 'lucide-react'
import boboBottlePhoto from '../../../bidon.png'
import { cartStorageKey, getOperationsData, getProductAvailability, paymentMethods, saveOrder, subscribeToOperations } from '../../services/operationsService.js'
import { formatKz, localDateValue } from '../../utils/formatters.js'
import '../../storefront.css'

const StoreContext = createContext(null)
const useStore = () => useContext(StoreContext)
const storeYear = new Date().getFullYear()

function readCart() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(cartStorageKey) || '[]')
    return Array.isArray(stored) ? stored.filter((item) => item?.productId && Number.isInteger(item.quantity) && item.quantity > 0) : []
  } catch (error) {
    console.error('Não foi possível ler o carrinho guardado.', error)
    return []
  }
}

function loadOperations() {
  try {
    return { data: getOperationsData(), error: '' }
  } catch (error) {
    return { data: null, error: `Não foi possível carregar a loja: ${error.message}` }
  }
}

function productStock(product) {
  return getProductAvailability(product.id)
}

function Brand({ compact = false }) {
  const { settings } = useStore()
  return <Link className={`store-brand${compact ? ' store-brand--compact' : ''}`} to="/loja" aria-label={`${settings.appearance.storeName} — página inicial`}>
    {settings.company.logo
      ? <img src={settings.company.logo} alt="" />
      : <span className="store-brand-mark"><Droplets size={23} strokeWidth={2.2} /></span>}
    <span><strong>{settings.appearance.storeName}</strong>{!compact && <small>ÁGUA PURIFICADA</small>}</span>
  </Link>
}

export default function StorefrontPage() {
  const [operations, setOperations] = useState(loadOperations)
  const [cart, setCart] = useState(readCart)
  const [message, setMessage] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const data = operations.data
  const settings = data?.settings

  useEffect(() => subscribeToOperations(() => setOperations(loadOperations())), [])
  useEffect(() => {
    try {
      window.localStorage.setItem(cartStorageKey, JSON.stringify(cart))
    } catch (error) {
      console.error(`Não foi possível guardar o carrinho neste navegador: ${error.message}`)
    }
  }, [cart])
  useEffect(() => {
    if (settings) {
      document.documentElement.style.setProperty('--store-primary', settings.appearance.primaryColor)
      document.documentElement.style.setProperty('--store-secondary', settings.appearance.secondaryColor)
    }
  }, [settings])
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const catalog = useMemo(() => (data?.products || []).filter((product) => product.active && product.price > 0 && productStock(product) > 0), [data])
  const cartLines = cart.map((entry) => {
    const product = data?.products.find((item) => item.id === entry.productId)
    return product ? { ...entry, product, available: productStock(product), subtotal: product.price * entry.quantity } : null
  }).filter(Boolean)
  function showMessage(nextMessage) {
    setMessage(nextMessage ? { ...nextMessage, path: location.pathname } : null)
  }

  function addToCart(product, amount = 1) {
    const available = productStock(product)
    const inCart = cart.find((entry) => entry.productId === product.id)?.quantity || 0
    if (inCart + amount > available) {
      showMessage({ type: 'error', text: `Stock insuficiente para ${product.name}. Existem ${available} unidade(s) disponíveis.` })
      return
    }
    setCart((current) => {
      const currentItem = current.find((entry) => entry.productId === product.id)
      return currentItem
        ? current.map((entry) => entry.productId === product.id ? { ...entry, quantity: entry.quantity + amount } : entry)
        : [...current, { productId: product.id, quantity: amount }]
    })
    showMessage({ type: 'success', text: `${product.name} adicionado ao carrinho.` })
  }

  function setCartQuantity(productId, quantity) {
    const product = data?.products.find((item) => item.id === productId)
    const nextQuantity = Number(quantity)
    const currentQuantity = cart.find((item) => item.productId === productId)?.quantity || 0
    if (!product || !Number.isInteger(nextQuantity) || nextQuantity < 1 ||
      (nextQuantity > currentQuantity && nextQuantity > productStock(product))) {
      showMessage({ type: 'error', text: 'A quantidade seleccionada ultrapassa o stock disponível.' })
      return
    }
    setCart((current) => current.map((entry) => entry.productId === productId ? { ...entry, quantity: nextQuantity } : entry))
  }

  function removeFromCart(productId) {
    setCart((current) => current.filter((entry) => entry.productId !== productId))
  }

  const value = { data, settings, catalog, cart, cartLines, cartCount, message, setMessage: showMessage, addToCart, setCart, setCartQuantity, removeFromCart, navigate }
  if (!data) return <main className="store-error"><Droplets size={30} /><h1>Loja temporariamente indisponível</h1><p>{operations.error}</p><Link to="/admin">Abrir painel de gestão</Link></main>

  return <StoreContext.Provider value={value}>
    <div className="storefront">
      <div className="store-topline"><span><Truck size={14} /> {settings.delivery.estimatedTime || 'Entrega de água com qualidade, directamente até si.'}</span><Link to="/acompanhar">Acompanhar encomenda <ArrowUpRight size={13} /></Link></div>
      <header className="store-header">
        <Brand />
        <nav className="store-nav" aria-label="Navegação da loja">
          <Link to="/loja">Início</Link><Link to="/loja/produtos">Produtos</Link><a href="/loja#como-funciona">Como funciona</a><Link to="/acompanhar">Acompanhar pedido</Link>
        </nav>
        <div className="store-header-actions"><Link className="store-cart-link" to="/loja/carrinho" aria-label={`Carrinho, ${cartCount} produtos`}><ShoppingCart size={19} /><span>Carrinho</span>{cartCount > 0 && <b>{cartCount}</b>}</Link><Link className="store-header-cta" to="/loja/produtos">Comprar agora <ArrowRight size={15} /></Link></div>
      </header>
      {message?.path === location.pathname && <div className={`store-message store-message--${message.type}`} role="status">{message.type === 'success' ? <Check size={16} /> : <ShieldCheck size={16} />}{message.text}<button type="button" aria-label="Fechar mensagem" onClick={() => setMessage(null)}>×</button></div>}
      <Outlet />
      <StoreFooter />
    </div>
  </StoreContext.Provider>
}

function StoreFooter() {
  const { settings } = useStore()
  const contactPhone = settings.commerce.contactPhone || settings.company.phone
  const contactEmail = settings.commerce.contactEmail || settings.company.email
  return <footer className="store-footer">
    <div className="store-footer-main"><div className="store-footer-about"><Brand /><p>{settings.company.description || settings.commerce.storeDescription || 'Água purificada com cuidado, para o bem-estar de toda a família.'}</p></div>
      <div><h3>Contactos</h3>{contactPhone && <a href={`tel:${contactPhone}`}><Phone size={15} />{contactPhone}</a>}{contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}{settings.company.address && <span><MapPin size={15} />{settings.company.address}{settings.company.municipality ? `, ${settings.company.municipality}` : ''}</span>}</div>
      <div><h3>Horário de atendimento</h3><span><Clock3 size={15} />{settings.commerce.openingTime} – {settings.commerce.closingTime}</span><p>{settings.commerce.days.join(' · ') || 'Consulte-nos para o horário de atendimento.'}</p><Link to="/admin">Área de gestão <ArrowUpRight size={13} /></Link></div>
    </div><div className="store-footer-bottom"><span>© {storeYear} {settings.appearance.storeName}. Todos os direitos reservados.</span><span>Qualidade em cada gota <Droplets size={14} /></span></div>
  </footer>
}

function PageHeading({ eyebrow, title, description }) {
  return <div className="store-page-heading"><span>{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
}

function BottleIllustration({ capacity }) {
  return <svg className="product-bottle" viewBox="0 0 170 190" role="img" aria-label={`Ilustração de bidão de ${capacity} litros`}>
    <ellipse cx="85" cy="174" rx="50" ry="9" fill="#c7dce9" opacity=".6" />
    <path d="M66 22h38v17l15 13c6 5 9 13 9 21v77c0 11-8 19-19 19H61c-11 0-19-8-19-19V73c0-8 3-16 9-21l15-13z" fill="#fff" stroke="#abd2e7" strokeWidth="3" />
    <path d="M53 88c19-7 45 7 72 0v62c0 6-5 11-11 11H61c-6 0-11-5-11-11V89z" fill="#b9e6f4" opacity=".8" />
    <path d="M67 22h36v14H67z" fill="#d9eff8" stroke="#abd2e7" strokeWidth="2" />
    <path d="M73 9h24v13H73z" rx="3" fill="#fff" stroke="#abd2e7" strokeWidth="2" />
    <path d="M51 83h76" stroke="#d4eaf3" strokeWidth="3" />
    <path d="M65 64c-4 9-8 13-8 19a8 8 0 0 0 16 0c0-6-4-10-8-19z" fill="#4ab7df" opacity=".85" />
    <text x="85" y="126" textAnchor="middle" fill="#126c9e" fontFamily="Arial, sans-serif" fontSize="16" fontWeight="700">BOBO</text>
    <text x="85" y="143" textAnchor="middle" fill="#5795b2" fontFamily="Arial, sans-serif" fontSize="10">{capacity} LITROS</text>
  </svg>
}

export function HomePage() {
  const { settings, catalog } = useStore()
  return <main>
    <section className="store-hero">
      <div className="store-hero-copy"><span className="store-kicker"><Sparkles size={14} /> PURA, FRESCA, PERTO DE SI</span>
        <h1>Água de qualidade,<br /><em>entregue até si.</em></h1>
        <p>{settings.company.description || settings.commerce.storeDescription || 'Hidratação de confiança para a sua casa e para o seu negócio. Escolha os seus bidões e nós tratamos do resto.'}</p>
        <div className="store-hero-actions"><Link className="store-button store-button--primary" to="/loja/produtos">Comprar agora <ArrowRight size={17} /></Link><a className="store-text-link" href="#beneficios">Conheça a BOBO <ArrowDown size={15} /></a></div>
        <div className="store-hero-proof"><span><ShieldCheck size={16} /> Qualidade cuidada</span><i /><span><Truck size={16} /> Entrega conveniente</span></div>
      </div>
      <div className="store-hero-art"><div className="hero-art-orbit hero-art-orbit--one" aria-hidden="true" /><div className="hero-water-drop" aria-hidden="true"><Droplets size={64} strokeWidth={1.2} /></div><div className="hero-bottle-wrap"><img className="hero-bottle-photo" src={boboBottlePhoto} alt="Bidão BOBO Água purificada de 19 litros com tampa azul" /></div><span className="hero-art-label"><Waves size={16} /> Hidratação para todos os dias</span></div>
    </section>
    <section className="store-benefits" id="beneficios"><div><span className="benefit-icon"><ShieldCheck size={21} /></span><span><strong>Qualidade de confiança</strong><small>Um cuidado que começa em cada gota.</small></span></div><div><span className="benefit-icon"><Truck size={21} /></span><span><strong>Entrega conveniente</strong><small>Receba a sua encomenda onde precisa.</small></span></div><div><span className="benefit-icon"><Droplets size={21} /></span><span><strong>Opções para todos</strong><small>Encontre a capacidade ideal para si.</small></span></div></section>
    <section className="store-section store-popular"><div className="store-section-heading"><div><span>O CATÁLOGO BOBO</span><h2>Escolhas populares</h2><p>Bidões para o dia-a-dia, casa ou empresa.</p></div><Link to="/loja/produtos">Ver todos os produtos <ArrowRight size={16} /></Link></div><ProductGrid products={catalog.slice(0, 3)} /></section>
    <section className="store-how" id="como-funciona"><div className="store-how-intro"><span>É SIMPLES</span><h2>A sua água, em poucos passos.</h2><p>Faça o seu pedido online e acompanhe cada etapa até à entrega.</p><Link className="store-button store-button--primary" to="/loja/produtos">Escolher produtos <ArrowRight size={16} /></Link></div><div className="store-steps"><div><b>01</b><span><strong>Escolha</strong><small>Seleccione os bidões e quantidades que precisa.</small></span></div><div><b>02</b><span><strong>Encomende</strong><small>Indique onde entregar e como prefere pagar.</small></span></div><div><b>03</b><span><strong>Acompanhe</strong><small>Consulte o estado da sua encomenda com o código.</small></span></div></div></section>
    {settings.commerce.storeDescription && <section className="store-about"><Droplets size={20} /><p>{settings.commerce.storeDescription}</p></section>}
  </main>
}

function ProductGrid({ products }) {
  const { addToCart } = useStore()
  if (!products.length) return <div className="store-empty-products"><Droplets size={25} /><strong>Produtos temporariamente indisponíveis</strong><span>Estamos a actualizar o catálogo. Volte a consultar em breve.</span></div>
  return <div className="store-product-grid">{products.map((product) => <article className="store-product-card" key={product.id}>
    <div className="store-product-art"><span>ÁGUA BOBO</span><BottleIllustration capacity={product.capacity} /></div><div className="store-product-copy"><span className="store-product-capacity">{product.capacity} L <i /> Disponível</span><h3>{product.name}</h3>{product.description && <p>{product.description}</p>}<div className="store-product-buy"><strong>{formatKz(product.price)}</strong><button className="store-add-button" onClick={() => addToCart(product)} aria-label={`Adicionar ${product.name} ao carrinho`}><Plus size={17} /><span>Adicionar</span></button></div></div>
  </article>)}</div>
}

export function CatalogPage() {
  const { catalog } = useStore()
  return <main className="store-content-page"><PageHeading eyebrow="LOJA BOBO" title="Os nossos produtos" description="Água de qualidade para a sua casa, família e negócio." /><ProductGrid products={catalog} /></main>
}

export function CartPage() {
  const { cartLines, cart, setCart, setCartQuantity, removeFromCart, settings } = useStore()
  const subtotal = cartLines.reduce((sum, item) => sum + item.subtotal, 0)
  const missingItems = cart.filter((item) => !cartLines.some((line) => line.productId === item.productId))
  const stockChanged = cartLines.some((item) => item.quantity > item.available)
  const stale = missingItems.length > 0 || stockChanged
  return <main className="store-content-page store-cart-page"><PageHeading eyebrow="A SUA SELECÇÃO" title="Carrinho de compras" description="Revise os produtos e as quantidades antes de continuar." />
    {!cart.length ? <div className="store-empty-cart"><span><ShoppingBag size={26} /></span><h2>O seu carrinho está vazio</h2><p>Explore os nossos produtos e escolha o que precisa.</p><Link className="store-button store-button--primary" to="/loja/produtos">Ver produtos <ArrowRight size={16} /></Link></div> : <div className="store-cart-layout">
      <div className="store-cart-items">{cartLines.map((item) => <article className="store-cart-item" key={item.productId}><div className="store-cart-art"><BottleIllustration capacity={item.product.capacity} /></div><div className="store-cart-product"><span>{item.product.capacity} litros</span><strong>{item.product.name}</strong><small>{formatKz(item.product.price)} / unidade</small></div><div className="store-quantity"><button aria-label={`Diminuir quantidade de ${item.product.name}`} onClick={() => item.quantity > 1 ? setCartQuantity(item.productId, item.quantity - 1) : removeFromCart(item.productId)}><Minus size={14} /></button><span>{item.quantity}</span><button aria-label={`Aumentar quantidade de ${item.product.name}`} disabled={item.quantity >= item.available} onClick={() => setCartQuantity(item.productId, item.quantity + 1)}><Plus size={14} /></button></div><strong className="store-cart-subtotal">{formatKz(item.subtotal)}</strong><button className="store-remove-item" aria-label={`Remover ${item.product.name}`} onClick={() => removeFromCart(item.productId)}><Trash2 size={16} /></button><small className="store-availability-note">{item.available} disponíveis</small></article>)}
        {stale && <div className="store-inline-alert" role="alert">
          A disponibilidade do stock mudou. Reduza as quantidades ou remova os produtos indisponíveis antes de continuar.
          {missingItems.length > 0 && <button type="button" className="store-remove-unavailable" onClick={() => setCart((current) => current.filter((item) => !missingItems.some((missing) => missing.productId === item.productId)))}>Remover produtos já eliminados</button>}
        </div>}
      </div><aside className="store-order-summary"><h2>Resumo do pedido</h2><div><span>Subtotal dos produtos</span><strong>{formatKz(subtotal)}</strong></div><div><span>Entrega</span><strong>Calculada no checkout</strong></div>{settings.delivery.minimumOrder > 0 && <small>Encomenda mínima: {formatKz(settings.delivery.minimumOrder)}</small>}{stale ? <button type="button" className="store-button store-button--primary" disabled>Continuar para checkout <ArrowRight size={16} /></button> : <Link className="store-button store-button--primary" to="/loja/checkout">Continuar para checkout <ArrowRight size={16} /></Link>}<Link className="store-back-link" to="/loja/produtos">Continuar a comprar</Link></aside>
    </div>}
  </main>
}

export function CheckoutPage() {
  const { cart, cartLines, settings, setCart, navigate, setMessage } = useStore()
  const [form, setForm] = useState({ customer: '', phone: '', address: '', municipality: settings.company.municipality || '', neighborhood: '', reference: '', payment: Object.keys(settings.payments).find((method) => settings.payments[method]) || '', zone: settings.delivery.zones[0]?.name || '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const subtotal = cartLines.reduce((sum, item) => sum + item.subtotal, 0)
  const zone = settings.delivery.zones.find((item) => item.name === form.zone)
  const deliveryFee = zone?.fee || 0
  const paymentsEnabled = paymentMethods.filter((method) => settings.payments[method])
  const stockIsValid = cart.length > 0 && cartLines.length === cart.length && cartLines.every((item) => item.quantity <= item.available)

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    if (!cart.length) return setError('O carrinho está vazio. Adicione um produto antes de finalizar.')
    if (!stockIsValid) return setError('O stock de um ou mais produtos foi alterado. Actualize o carrinho antes de continuar.')
    if (subtotal < Number(settings.delivery.minimumOrder || 0)) return setError(`O valor mínimo de encomenda é ${formatKz(settings.delivery.minimumOrder)}.`)
    if (!paymentsEnabled.includes(form.payment)) return setError('Seleccione uma forma de pagamento disponível.')
    if (settings.delivery.zones.length && !zone) return setError('Seleccione uma zona de entrega válida.')
    setSaving(true)
    try {
      const code = `BO-${Date.now().toString(36).toUpperCase()}-${globalThis.crypto?.randomUUID?.().slice(0, 6).toUpperCase() || Math.random().toString(36).slice(2, 8).toUpperCase()}`
      saveOrder({
        code,
        customer: form.customer,
        phone: form.phone,
        address: `${form.address.trim()}${zone ? ` · ${zone.name}` : ''}`,
        municipality: form.municipality,
        neighborhood: form.neighborhood,
        reference: form.reference,
        items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        deliveryFee,
        payment: form.payment,
        date: localDateValue(),
        validateAvailability: true,
      })
      setCart([])
      navigate(`/loja/encomenda/${encodeURIComponent(code)}`)
    } catch (submitError) {
      setError(submitError.message)
      setMessage({ type: 'error', text: submitError.message })
    } finally {
      setSaving(false)
    }
  }

  if (!cart.length) return <main className="store-content-page"><PageHeading eyebrow="FINALIZAR PEDIDO" title="Checkout" /><div className="store-empty-cart"><h2>O carrinho está vazio</h2><p>Adicione produtos para iniciar a encomenda.</p><Link className="store-button store-button--primary" to="/loja/produtos">Ver produtos <ArrowRight size={16} /></Link></div></main>
  return <main className="store-content-page"><PageHeading eyebrow="FINALIZAR PEDIDO" title="Os seus dados de entrega" description="Preencha os dados para prepararmos a sua encomenda." />
    <div className="store-checkout-layout"><form className="store-checkout-form" onSubmit={submit}>
      <section><h2><span>01</span> Dados do cliente</h2><div className="store-checkout-fields">
        <label className="store-field"><span>Nome completo *</span><input autoComplete="name" required value={form.customer} onChange={(event) => setField('customer', event.target.value)} /></label>
        <label className="store-field"><span>Número de telefone *</span><input type="tel" autoComplete="tel" required minLength="6" value={form.phone} onChange={(event) => setField('phone', event.target.value)} /></label>
        <label className="store-field store-field--wide"><span>Endereço de entrega *</span><input autoComplete="street-address" required value={form.address} onChange={(event) => setField('address', event.target.value)} placeholder="Rua, avenida e número" /></label>
        <label className="store-field"><span>Município *</span><input required value={form.municipality} onChange={(event) => setField('municipality', event.target.value)} /></label>
        <label className="store-field"><span>Bairro *</span><input required value={form.neighborhood} onChange={(event) => setField('neighborhood', event.target.value)} /></label>
        {settings.delivery.zones.length > 0 && <label className="store-field"><span>Zona de entrega *</span><select required value={form.zone} onChange={(event) => setField('zone', event.target.value)}><option value="">Seleccione a zona</option>{settings.delivery.zones.map((item) => <option key={item.name} value={item.name}>{item.name} · {formatKz(item.fee)}</option>)}</select></label>}
        <label className={`store-field${settings.delivery.zones.length ? '' : ' store-field--wide'}`}><span>Ponto de referência (opcional)</span><input value={form.reference} onChange={(event) => setField('reference', event.target.value)} /></label>
      </div></section>
      <section><h2><span>02</span> Forma de pagamento</h2><div className="store-payment-options">{paymentsEnabled.map((method) => <label key={method} className={form.payment === method ? 'is-selected' : ''}><input type="radio" name="payment" required value={method} checked={form.payment === method} onChange={() => setField('payment', method)} /><span><strong>{method}</strong><small>Pagamento combinado no momento da entrega ou por contacto.</small></span></label>)}{!paymentsEnabled.length && <p className="store-inline-alert">Não há formas de pagamento activas. Contacte a BOBO antes de encomendar.</p>}</div></section>
      {error && <div className="store-inline-alert" role="alert">{error}</div>}
      {!stockIsValid && <div className="store-inline-alert" role="alert">O stock do carrinho mudou. Volte ao carrinho e actualize as quantidades.</div>}
      <button className="store-button store-button--primary store-submit" disabled={saving || !stockIsValid || !paymentsEnabled.length}><Check size={17} />{saving ? 'A processar...' : 'Confirmar encomenda'}</button>
    </form>
    <aside className="store-order-summary store-checkout-summary"><h2>Resumo da encomenda</h2>{cartLines.map((item) => <div className="store-summary-product" key={item.productId}><span>{item.quantity} × {item.product.name}</span><strong>{formatKz(item.subtotal)}</strong></div>)}<div><span>Subtotal dos produtos</span><strong>{formatKz(subtotal)}</strong></div><div><span>Taxa de entrega{zone ? ` · ${zone.name}` : ''}</span><strong>{formatKz(deliveryFee)}</strong></div><div className="store-summary-total"><span>Total</span><strong>{formatKz(subtotal + deliveryFee)}</strong></div>{settings.delivery.estimatedTime && <small><Truck size={14} /> Prazo estimado: {settings.delivery.estimatedTime}</small>}{settings.delivery.minimumOrder > 0 && <small>Valor mínimo: {formatKz(settings.delivery.minimumOrder)}</small>}</aside></div>
  </main>
}

export function ConfirmationPage() {
  const { code } = useParams()
  const { data } = useStore()
  const order = data.orders.find((item) => item.code.toLowerCase() === code.toLowerCase())
  if (!order) return <main className="store-content-page"><div className="store-confirmation"><span className="confirmation-icon confirmation-icon--error"><PackageCheck size={31} /></span><h1>Não encontrámos esta encomenda</h1><p>Verifique o endereço ou consulte o estado com o seu código e telefone.</p><Link className="store-button store-button--primary" to="/acompanhar">Acompanhar encomenda</Link></div></main>
  return <main className="store-content-page"><div className="store-confirmation"><span className="confirmation-icon"><Check size={31} /></span><span className="store-kicker">PEDIDO RECEBIDO</span><h1>Obrigado, {order.customer.split(' ')[0]}!</h1><p>A sua encomenda foi registada. Guarde o código abaixo para acompanhar o estado.</p><div className="confirmation-code"><span>CÓDIGO DE ACOMPANHAMENTO</span><strong>{order.code}</strong></div>
    <div className="confirmation-order-details"><div><span>Produtos</span><strong>{formatKz(order.subtotal ?? order.total - (order.deliveryFee || 0))}</strong></div><div><span>Entrega</span><strong>{formatKz(order.deliveryFee || 0)}</strong></div><div><span>Total</span><strong>{formatKz(order.total)}</strong></div><div><span>Estado actual</span><strong className="confirmation-status">{order.status}</strong></div></div>
    <div className="confirmation-products">{order.items.map((item) => <p key={item.productId}>{item.quantity} × {item.name} <strong>{formatKz(item.quantity * item.unitPrice)}</strong></p>)}</div>
    <div className="confirmation-actions"><Link className="store-button store-button--primary" to="/acompanhar">Acompanhar pedido <ArrowRight size={16} /></Link><Link className="store-back-link" to="/loja">Voltar à loja</Link></div></div></main>
}

export function TrackingPage() {
  const { data, setMessage } = useStore()
  const [form, setForm] = useState({ code: '', phone: '' })
  const [orderId, setOrderId] = useState(null)
  const [error, setError] = useState('')
  const order = data.orders.find((item) => item.id === orderId)
  function submit(event) {
    event.preventDefault()
    const match = data.orders.find((item) => item.code.toLowerCase() === form.code.trim().toLowerCase() && item.phone.trim() === form.phone.trim())
    if (!match) {
      setOrderId(null)
      setError('Não encontrámos uma encomenda com esse código e número de telefone.')
      return
    }
    setError('')
    setOrderId(match.id)
    setMessage(null)
  }
  return <main className="store-content-page store-track-page"><PageHeading eyebrow="ESTADO DO PEDIDO" title="Acompanhe a sua encomenda" description="Introduza o código do pedido e o telefone usado no checkout." />
    <form className="store-track-form" onSubmit={submit}><label className="store-field"><span>Código da encomenda *</span><input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="Ex.: BO-..." /></label><label className="store-field"><span>Número de telefone *</span><input type="tel" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><button className="store-button store-button--primary"><PackageCheck size={17} /> Consultar estado</button></form>
    {error && <div className="store-inline-alert" role="alert">{error}</div>}
    {order && <section className="store-tracking-result"><div className="tracking-result-head"><span className="confirmation-icon"><Truck size={25} /></span><div><span>ENCOMENDA {order.code}</span><h2>{order.status}</h2></div><small>{new Date(`${order.date}T00:00:00`).toLocaleDateString('pt-AO')}</small></div><div className="tracking-items">{order.items.map((item) => <span key={item.productId}>{item.quantity} × {item.name}</span>)}</div><div className="tracking-total"><span>Total da encomenda</span><strong>{formatKz(order.total)}</strong></div><div className="tracking-timeline">{order.history.slice().reverse().map((entry, index) => <div className="tracking-step" key={`${entry.status}-${entry.date}`}><span className={index === order.history.length - 1 ? 'is-current' : 'is-complete'}>{index === order.history.length - 1 ? <Droplets size={13} /> : <Check size={13} />}</span><div><strong>{entry.status}</strong><small>{new Date(entry.date).toLocaleString('pt-AO')} · {entry.note}</small></div></div>)}</div></section>}
  </main>
}
