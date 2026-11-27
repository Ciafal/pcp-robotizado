import React from 'react'
import { StockHistoryKPIs } from '../../types/pcp-stock-history'
import { formatTons3Decimals, formatPercentPtBr } from '../../lib/formatters-ptbr'
import { Card } from '../ui/card'
import {
  Boxes,
  Building2,
  Users,
  Factory,
  CheckCircle2,
  Lock,
  AlertTriangle,
  Truck,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react'

interface StockHistoryCardsGridProps {
  kpis: StockHistoryKPIs
  onCardClick: (cardKey: string, cardTitle: string) => void
}

export const StockHistoryCardsGrid: React.FC<StockHistoryCardsGridProps> = ({
  kpis,
  onCardClick,
}) => {
  const cards = [
    {
      key: 'estoque_total',
      title: 'Estoque Total',
      value: formatTons3Decimals(kpis.estoque_total),
      sub: kpis.data_mais_recente
        ? `Posição em ${kpis.data_mais_recente.split('-').reverse().join('/')}`
        : 'Sem dados',
      icon: Boxes,
      border: 'border-l-[#004c97]',
      highlight: 'bg-blue-50/50',
    },
    {
      key: 'estoque_ciafal',
      title: 'Estoque Ciafal',
      value: formatTons3Decimals(kpis.estoque_ciafal),
      sub: 'Operações próprias',
      icon: Building2,
      border: 'border-l-indigo-600',
    },
    {
      key: 'estoque_terceiros',
      title: 'Ciafal / Terceiros',
      value: formatTons3Decimals(kpis.estoque_terceiros),
      sub: 'KS, Sidercentro, Ferradura',
      icon: Users,
      border: 'border-l-amber-500',
    },
    {
      key: 'estoque_arcelor',
      title: 'Estoque Arcelor',
      value: formatTons3Decimals(kpis.estoque_arcelor),
      sub: 'Consolidado Arcelor',
      icon: Factory,
      border: 'border-l-orange-500',
    },
    {
      key: 'estoque_vallourec',
      title: 'Estoque Vallourec',
      value: formatTons3Decimals(kpis.estoque_vallourec),
      sub: 'Consolidado Vallourec',
      icon: Factory,
      border: 'border-l-purple-500',
    },
    {
      key: 'estoque_livre',
      title: 'Utilização Livre',
      value: formatTons3Decimals(kpis.estoque_livre),
      sub: 'Disponível para PCP',
      icon: CheckCircle2,
      border: 'border-l-emerald-600',
    },
    {
      key: 'estoque_bloqueado',
      title: 'Estoque Bloqueado',
      value: formatTons3Decimals(kpis.estoque_bloqueado),
      sub: 'Aguardando liberação',
      icon: Lock,
      border: 'border-l-rose-500',
    },
    {
      key: 'estoque_cq',
      title: 'Controle de Qualidade',
      value: formatTons3Decimals(kpis.estoque_cq),
      sub: 'Inspeção técnica',
      icon: AlertTriangle,
      border: 'border-l-yellow-500',
    },
    {
      key: 'estoque_transito',
      title: 'Trânsito e TE',
      value: formatTons3Decimals(kpis.estoque_transito),
      sub: 'Transferências entre centros',
      icon: Truck,
      border: 'border-l-cyan-600',
    },
    {
      key: 'variacao_periodo',
      title: 'Variação no Período',
      value: formatTons3Decimals(kpis.variacao_periodo, { includeSign: true }),
      sub:
        kpis.variacao_periodo_pct !== null
          ? `${formatPercentPtBr(kpis.variacao_periodo_pct)} vs anterior`
          : 'não aplicável (saldo inicial = 0)',
      icon:
        kpis.variacao_periodo > 0.001
          ? TrendingUp
          : kpis.variacao_periodo < -0.001
            ? TrendingDown
            : Minus,
      border:
        kpis.variacao_periodo > 0.001
          ? 'border-l-blue-600'
          : kpis.variacao_periodo < -0.001
            ? 'border-l-slate-600'
            : 'border-l-slate-400',
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-5">
      {cards.map((card) => {
        const IconComponent = card.icon
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onCardClick(card.key, card.title)}
            className="text-left w-full transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004c97] rounded-lg"
            aria-label={`Ver detalhes do card ${card.title}`}
          >
            <Card
              className={`p-3 h-full border-slate-200 shadow-sm border-l-4 ${card.border} ${card.highlight || 'bg-white'} hover:shadow-md transition-shadow`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-slate-600 truncate uppercase tracking-wider">
                  {card.title}
                </span>
                <IconComponent className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
              <div className="text-base font-bold text-slate-900 tracking-tight font-mono">
                {card.value}
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-1">{card.sub}</div>
            </Card>
          </button>
        )
      })}
    </div>
  )
}
