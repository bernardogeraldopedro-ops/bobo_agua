import { useEffect, useState } from 'react'
import { Check, Plus, Settings2, Trash2 } from 'lucide-react'
import { capacities, defaultSettings, getOperationsData, saveSettings, subscribeToOperations } from '../../services/operationsService.js'

const daysOfWeek = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo']

function loadSettings() {
  try {
    return { settings: getOperationsData().settings, error: '' }
  } catch (error) {
    return { settings: defaultSettings, error: `Não foi possível carregar as configurações: ${error.message}` }
  }
}

function SettingsCard({ title, description, children }) {
  return <section className="panel settings-card"><div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div></div>{children}</section>
}

export default function SettingsPage() {
  const [state, setState] = useState(loadSettings)
  const [notice, setNotice] = useState(null)
  const [saving, setSaving] = useState(false)
  const settings = state.settings

  useEffect(() => subscribeToOperations(() => setState(loadSettings())), [])
  const update = (section, key, value) => setState((current) => ({
    ...current,
    settings: { ...current.settings, [section]: { ...current.settings[section], [key]: value } },
  }))

  function submit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      saveSettings(settings)
      setState(loadSettings())
      setNotice({ type: 'success', message: 'Configurações guardadas e partilhadas com a loja digital.' })
    } catch (error) {
      setNotice({ type: 'error', message: error.message })
    } finally {
      setSaving(false)
    }
  }

  return <div className="admin-module-page settings-page">
    <section className="page-heading"><div><div className="eyebrow">PAINEL ADMINISTRATIVO <span /></div><h1>Configurações</h1><p>Dados da empresa, operação, entregas e aparência da loja digital.</p></div></section>
    {state.error && <div className="module-notice module-notice--error" role="alert">{state.error}</div>}
    {notice && <div className={`module-notice module-notice--${notice.type}`} role="status">{notice.type === 'success' ? <Check size={16} /> : <Settings2 size={16} />}{notice.message}</div>}
    <form className="settings-form" onSubmit={submit}>
      <SettingsCard title="Perfil da empresa" description="Informações de contacto e localização apresentadas aos clientes.">
        <div className="form-grid">
          <label className="form-field"><span>Nome comercial</span><input required value={settings.company.name} onChange={(event) => update('company', 'name', event.target.value)} /></label>
          <label className="form-field"><span>Logótipo (URL da imagem)</span><input type="url" placeholder="https://..." value={settings.company.logo} onChange={(event) => update('company', 'logo', event.target.value)} /></label>
          <label className="form-field form-field--wide"><span>Descrição da empresa</span><textarea rows="3" value={settings.company.description} onChange={(event) => update('company', 'description', event.target.value)} /></label>
          <label className="form-field"><span>Telefone</span><input type="tel" value={settings.company.phone} onChange={(event) => update('company', 'phone', event.target.value)} /></label>
          <label className="form-field"><span>Email</span><input type="email" value={settings.company.email} onChange={(event) => update('company', 'email', event.target.value)} /></label>
          <label className="form-field form-field--wide"><span>Endereço</span><input value={settings.company.address} onChange={(event) => update('company', 'address', event.target.value)} /></label>
          <label className="form-field"><span>Município</span><input value={settings.company.municipality} onChange={(event) => update('company', 'municipality', event.target.value)} /></label>
          <label className="form-field"><span>Província</span><input value={settings.company.province} onChange={(event) => update('company', 'province', event.target.value)} /></label>
        </div>
      </SettingsCard>

      <SettingsCard title="Configurações comerciais" description="Horário, dias de funcionamento e informação pública da loja.">
        <div className="form-grid">
          <label className="form-field"><span>Abertura</span><input type="time" value={settings.commerce.openingTime} onChange={(event) => update('commerce', 'openingTime', event.target.value)} /></label>
          <label className="form-field"><span>Fecho</span><input type="time" value={settings.commerce.closingTime} onChange={(event) => update('commerce', 'closingTime', event.target.value)} /></label>
          <fieldset className="settings-days form-field form-field--wide"><legend>Dias de funcionamento</legend><div>{daysOfWeek.map((day) => <label key={day}><input type="checkbox" checked={settings.commerce.days.includes(day)} onChange={(event) => update('commerce', 'days', event.target.checked ? [...settings.commerce.days, day] : settings.commerce.days.filter((item) => item !== day))} />{day}</label>)}</div></fieldset>
          <label className="form-field"><span>Contacto comercial</span><input type="tel" value={settings.commerce.contactPhone} onChange={(event) => update('commerce', 'contactPhone', event.target.value)} /></label>
          <label className="form-field"><span>Email comercial</span><input type="email" value={settings.commerce.contactEmail} onChange={(event) => update('commerce', 'contactEmail', event.target.value)} /></label>
          <label className="form-field form-field--wide"><span>Informação apresentada na loja</span><textarea rows="3" value={settings.commerce.storeDescription} onChange={(event) => update('commerce', 'storeDescription', event.target.value)} /></label>
        </div>
      </SettingsCard>

      <SettingsCard title="Configurações de entrega" description="Defina as zonas cobertas e as respectivas taxas em Kz.">
        <div className="settings-zone-list">
          {settings.delivery.zones.map((zone, index) => <div className="settings-zone-row" key={`zone-${index}`}>
            <label className="form-field"><span>Zona</span><input required value={zone.name} onChange={(event) => update('delivery', 'zones', settings.delivery.zones.map((item, row) => row === index ? { ...item, name: event.target.value } : item))} /></label>
            <label className="form-field"><span>Taxa (Kz)</span><input type="number" min="0" required value={zone.fee} onChange={(event) => update('delivery', 'zones', settings.delivery.zones.map((item, row) => row === index ? { ...item, fee: event.target.value } : item))} /></label>
            <button type="button" className="icon-button danger-action" aria-label={`Remover zona ${zone.name || index + 1}`} onClick={() => update('delivery', 'zones', settings.delivery.zones.filter((_, row) => row !== index))}><Trash2 size={16} /></button>
          </div>)}
          <button type="button" className="inline-action" onClick={() => update('delivery', 'zones', [...settings.delivery.zones, { name: '', fee: 0 }])}><Plus size={14} /> Adicionar zona de entrega</button>
        </div>
        <div className="form-grid settings-delivery-fields">
          <label className="form-field"><span>Prazo estimado de entrega</span><input placeholder="Ex.: 1–2 dias úteis" value={settings.delivery.estimatedTime} onChange={(event) => update('delivery', 'estimatedTime', event.target.value)} /></label>
          <label className="form-field"><span>Valor mínimo de encomenda (Kz)</span><input type="number" min="0" value={settings.delivery.minimumOrder} onChange={(event) => update('delivery', 'minimumOrder', event.target.value)} /></label>
        </div>
      </SettingsCard>

      <SettingsCard title="Configurações de pagamento" description="Activar os métodos aceites pela loja. Não são processados pagamentos reais.">
        <div className="settings-toggle-list">{Object.entries(settings.payments).map(([method, enabled]) => <label key={method}><span><strong>{method}</strong><small>Pagamento tratado fora da plataforma</small></span><input type="checkbox" checked={enabled} onChange={(event) => update('payments', method, event.target.checked)} /></label>)}</div>
      </SettingsCard>

      <SettingsCard title="Configurações de stock" description="Limites de alerta por capacidade e preferência de controlo de inventário.">
        <div className="form-grid settings-stock-grid">{capacities.map((capacity) => <label className="form-field" key={capacity}><span>Mínimo de bidões {capacity} L</span><input type="number" min="0" value={settings.stock.minimumByCapacity[capacity]} onChange={(event) => update('stock', 'minimumByCapacity', { ...settings.stock.minimumByCapacity, [capacity]: event.target.value })} /></label>)}
          <label className="form-field form-field--wide"><span>Modo de alertas de stock</span><select value={settings.stock.inventoryControl} onChange={(event) => update('stock', 'inventoryControl', event.target.value)}><option value="strict">Detalhado — apresentar saldo por produto</option><option value="advisory">Resumido — apresentar contagem de produtos</option></select></label>
          <label className="settings-inline-toggle form-field form-field--wide"><input type="checkbox" checked={settings.stock.lowStockAlerts} onChange={(event) => update('stock', 'lowStockAlerts', event.target.checked)} /><span>Mostrar alertas de stock baixo</span></label>
        </div>
      </SettingsCard>

      <SettingsCard title="Personalização da loja" description="Identidade visual aplicada à experiência pública de compra.">
        <div className="form-grid">
          <label className="form-field"><span>Nome apresentado na loja</span><input required value={settings.appearance.storeName} onChange={(event) => update('appearance', 'storeName', event.target.value)} /></label>
          <label className="form-field"><span>Cor principal</span><input type="color" value={settings.appearance.primaryColor} onChange={(event) => update('appearance', 'primaryColor', event.target.value)} /></label>
          <label className="form-field"><span>Cor secundária</span><input type="color" value={settings.appearance.secondaryColor} onChange={(event) => update('appearance', 'secondaryColor', event.target.value)} /></label>
          {settings.company.logo && <div className="settings-logo-preview form-field form-field--wide"><span>Pré-visualização do logótipo</span><img src={settings.company.logo} alt="Pré-visualização do logótipo" /></div>}
        </div>
      </SettingsCard>

      <div className="settings-savebar"><span>As alterações são guardadas no armazenamento local partilhado.</span><button className="primary-button" disabled={saving}><Check size={16} /> Guardar configurações</button></div>
    </form>
  </div>
}
