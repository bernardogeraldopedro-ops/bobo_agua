import { Construction } from 'lucide-react'
import { useParams } from 'react-router-dom'

const descriptions = {
  producao: 'Registo e acompanhamento da produção diária de água.',
  produtos: 'Gestão do catálogo, capacidades e preços dos produtos.',
  stock: 'Controlo de água disponível, bidões cheios e vasilhames.',
  vendas: 'Registo e consulta das vendas presenciais.',
  encomendas: 'Consulta e gestão dos estados das encomendas.',
  clientes: 'Cadastro e histórico de compras dos clientes.',
  distribuicao: 'Organização das rotas e atribuição de entregas.',
  despesas: 'Registo e acompanhamento das despesas operacionais.',
  relatorios: 'Indicadores de vendas, produção, despesas e resultados.',
  configuracoes: 'Preferências e dados da operação BOBO Água.',
}

export default function ModulePlaceholderPage() {
  const { module: moduleName } = useParams()
  const description = descriptions[moduleName] || 'Gestão da operação BOBO Água.'
  const title = moduleName ? moduleName.charAt(0).toUpperCase() + moduleName.slice(1) : 'Módulo'

  return (
    <section className="module-placeholder">
      <span className="placeholder-icon"><Construction size={24} /></span>
      <span className="eyebrow">PAINEL ADMINISTRATIVO</span>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="placeholder-notice">Este módulo será implementado na próxima fase do projecto.</div>
    </section>
  )
}
