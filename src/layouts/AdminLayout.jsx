import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Activity,
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Droplets,
  Factory,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react'

const navigation = [
  { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
  { label: 'Produção', path: 'producao', icon: Factory },
  { label: 'Produtos', path: 'produtos', icon: Package },
  { label: 'Stock', path: 'stock', icon: Boxes },
  { label: 'Vendas', path: 'vendas', icon: ShoppingBag },
  { label: 'Encomendas', path: 'encomendas', icon: ClipboardList },
  { label: 'Clientes', path: 'clientes', icon: Users },
  { label: 'Distribuição', path: 'distribuicao', icon: Truck },
  { label: 'Despesas', path: 'despesas', icon: Wallet },
  { label: 'Relatórios', path: 'relatorios', icon: ChartNoAxesCombined },
  { label: 'Configurações', path: 'configuracoes', icon: Settings },
]

const titles = Object.fromEntries(navigation.map((item) => [item.path, item.label]))
const today = new Intl.DateTimeFormat('pt-AO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  .format(new Date())
const currentYear = new Date().getFullYear()

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const location = useLocation()
  const activeSection = location.pathname.split('/').filter(Boolean).at(-1)
  const pageTitle = titles[activeSection] || 'Dashboard'

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? ' sidebar--open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Droplets size={23} strokeWidth={2.2} /></div>
          <div className="brand-name">bobo<span>.</span><small>WATER MANAGEMENT</small></div>
          <button className="icon-button sidebar-close" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar"><Droplets size={17} /></div>
          <div className="workspace-copy"><strong>BOBO Água</strong><span>Unidade principal</span></div>
          <ChevronDown size={16} className="workspace-chevron" />
        </div>

        <div className="sidebar-navigation">
          <div className="nav-caption">MENU PRINCIPAL</div>
          <nav className="side-nav" aria-label="Navegação principal">
            {navigation.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={`/admin/${path}`}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <Link className="nav-link store-admin-link" to="/loja"><ShoppingBag size={18} strokeWidth={1.8} /><span>Loja digital</span></Link>
        </div>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17} /></div>
            <div><strong>Precisa de ajuda?</strong><span>Fale com a nossa equipa</span></div>
            <span className="help-arrow">↗</span>
          </div>
          <div className="sidebar-user">
            <div className="user-avatar">AM</div>
            <div className="user-details"><strong>Administração</strong><span>Administrador</span></div>
            <span className="user-menu" aria-hidden="true">···</span>
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><span>Painel administrativo</span><span className="breadcrumb-separator">/</span><strong>{pageTitle}</strong></div>
          </div>
          <div className="topbar-actions">
            <span className="topbar-date">{today}</span>
            <div className="notification-wrap">
              <button
                className={`icon-button notification-button${notificationsOpen ? ' is-selected' : ''}`}
                aria-label="Notificações"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen(!notificationsOpen)}
              >
                <Bell size={19} /><i />
              </button>
              {notificationsOpen && (
                <div className="notification-popover">
                  <strong>Notificações</strong>
                  <p><span className="notification-dot" />Consulte os estados das encomendas no módulo Encomendas.</p>
                  <p><span className="notification-dot notification-dot--soft" />Os alertas de stock estão disponíveis no módulo Stock.</p>
                </div>
              )}
            </div>
            <div className="topbar-divider" />
            <div className="topbar-profile"><div className="user-avatar">AM</div><div><strong>Administração</strong><span>Gestor</span></div><ChevronDown size={15} /></div>
          </div>
        </header>

        <div className="page-content"><Outlet /></div>
        <footer className="app-footer"><span>© {currentYear} BOBO Água · Painel de gestão</span><span><Activity size={13} /> Sistema operacional <i /></span></footer>
      </main>
    </div>
  )
}
