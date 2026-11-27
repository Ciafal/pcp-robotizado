import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Mail,
  GitPullRequest,
  Warehouse,
  LayoutDashboard,
  CalendarRange,
  Layers,
  Activity,
  Sparkles,
  CalendarDays,
  BarChart3,
  Briefcase,
  Sliders,
  SlidersHorizontal,
  History,
  Building2,
  FileSpreadsheet,
  Cpu,
  CheckCircle2,
  Users,
  ShieldCheck,
  KeyRound,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Compass,
  Megaphone,
  Inbox,
  Clock,
  FileText,
  Bell,
  Calendar,
  Microscope,
  Boxes,
  GitCompare,
  AlertTriangle,
  Scissors,
  Maximize2,
  RefreshCw,
  TrendingUp,
  Wrench,
  PieChart,
  PackageCheck,
  Globe2,
  ShoppingBag,
  HelpCircle,
  RotateCcw,
  Network,
  ClipboardList,
  ClipboardCheck,
  BrainCircuit,
  ChartNoAxesCombined,
  FileCheck2,
  PlayCircle,
  Database,
  Factory,
  Route,
  Gauge,
  CalendarOff,
  XCircle,
  CheckSquare,
  Scale,
  ListChecks,
  Radio,
  Truck,
  TableProperties,
  LineChart as LineChartIcon,
} from 'lucide-react'
import { Can } from '@/components/auth/Can'
import { ADSimulatorSwitcher } from '@/components/auth/ADSimulatorSwitcher'
import { EnvironmentSelectorBadge } from './EnvironmentSelectorBadge'
import { Button } from '@/components/ui/button'

const logoCiafalBlue = 'https://img.usecurling.com/i?q=ciafal&color=blue'

interface NavSubItem {
  title: string
  href: string
  badge?: string
  permission?: string
  description?: string
  icon?: React.ComponentType<{ className?: string }>
  subItems?: NavSubItem[]
}
interface NavSectionItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
  permission?: string
  subItems?: NavSubItem[]
}

const navSections: NavSectionItem[] = [
  {
    title: 'Cockpit Executivo (IA)',
    href: '/pcp/cockpit-executivo',
    icon: Activity,
    badge: 'CIAFAL IA',
    permission: 'pcp.executive.view',
  },
  {
    title: 'Cockpit & Fila Fabril',
    href: '/pcp/cockpit',
    icon: LayoutDashboard,
  },
  {
    title: 'Resumo Geral',
    href: '/pcp/resumo-geral',
    icon: BarChart3,
    badge: 'Novo',
    permission: 'pcp.schedule.view',
  },
  {
    title: 'Gestão de Estoques',
    href: '/pcp/estoques',
    icon: Layers,
    badge: 'SAP &bull; WMS',
    permission: 'pcp.inventory.overview',
    subItems: [
      {
        title: 'Visão Geral',
        href: '/pcp/estoques',
        icon: Layers,
        permission: 'pcp.inventory.overview',
      },
      {
        title: 'Matéria-Prima — MP',
        href: '/pcp/estoques?tab=materia-prima',
        icon: Boxes,
        permission: 'pcp.inventory.raw_material',
      },
      {
        title: 'Semiacabados',
        href: '/pcp/estoques?tab=semiacabados',
        icon: Layers,
        permission: 'pcp.inventory.semi_finished',
      },
      {
        title: 'Produtos Acabados',
        href: '/pcp/estoques?tab=produtos-acabados',
        icon: FileSpreadsheet,
        permission: 'pcp.inventory.finished_goods',
      },
      {
        title: 'Cobertura & Projeções',
        href: '/pcp/estoques?tab=cobertura',
        icon: CalendarRange,
        permission: 'pcp.inventory.coverage',
      },
      {
        title: 'Divergências SAP × WMS',
        href: '/pcp/estoques?tab=divergencias',
        icon: GitCompare,
        permission: 'pcp.inventory.discrepancies',
      },
      {
        title: 'Alertas & IA',
        href: '/pcp/estoques?tab=alertas-ia',
        icon: Sparkles,
        permission: 'pcp.inventory.ai',
      },
    ],
  },
  {
    title: 'Central de Sequenciamento',
    href: '/pcp/sequenciamento',
    icon: Layers,
    badge: 'Hub',
    permission: 'pcp.schedule.view',
    subItems: [
      {
        title: 'Visão Geral',
        href: '/pcp/sequenciamento',
        icon: Layers,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Entregas PCP',
        href: '/pcp/entregas',
        icon: PackageCheck,
        permission: 'pcp.schedule.view',
        subItems: [
          {
            title: 'Montagem Programação',
            href: '/pcp/programacao/semanal',
            icon: CalendarRange,
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Resumo Mensal',
            href: '/pcp/entregas/resumo-mensal',
            icon: FileSpreadsheet,
            badge: 'Novo',
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Histórico de Entregas',
            href: '/pcp/entregas/historico',
            icon: History,
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Revisões',
            href: '/pcp/entregas/revisoes',
            icon: RotateCcw,
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Indicadores',
            href: '/pcp/entregas/indicadores',
            icon: BarChart3,
            permission: 'pcp.schedule.view',
          },
        ],
      },
      {
        title: 'Montagem Programação',
        href: '/pcp/sequenciamento/montagem-semanal',
        icon: CalendarDays,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Programação de Testes',
        href: '/pcp/sequenciamento/programacao-testes',
        icon: Sparkles,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Inventário de matéria-prima',
        href: '/pcp/sequenciamento/inventario-mp',
        icon: Boxes,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Oficina de Cilindros',
        href: '/pcp/oficina-cilindros',
        icon: Wrench,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Torre de Controle',
        href: '/pcp/sequenciamento/torre-controle',
        icon: Activity,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Operacional',
        href: '/pcp/sequenciamento/operacional',
        icon: Sparkles,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Sequenciamento (Gantt)',
        href: '/pcp/sequenciamento/programacao',
        icon: CalendarDays,
        permission: 'pcp.schedule.edit',
      },
      {
        title: 'Eficiência & Perdas',
        href: '/pcp/sequenciamento/eficiencia',
        icon: BarChart3,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Análise de Carteira (ZSD28C)',
        href: '/pcp/analise-carteira',
        icon: Briefcase,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Carteira (CRM / WMS)',
        href: '/pcp/sequenciamento/carteira',
        icon: Briefcase,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Cenários & Simulações',
        href: '/pcp/sequenciamento/cenarios',
        icon: Sliders,
        permission: 'pcp.schedule.simulate',
      },
      {
        title: 'Histórico & Versões',
        href: '/pcp/sequenciamento/historico',
        icon: History,
        permission: 'pcp.schedule.view',
      },
    ],
  },
  {
    title: 'Planejamento Mestre',
    href: '/pcp/planejamento',
    icon: CalendarRange,
    badge: 'PMP / S&OP',
    permission: 'pcp.masterplan.overview',
    subItems: [
      {
        title: 'Visão Geral (PMP)',
        href: '/pcp/planejamento',
        icon: Layers,
        permission: 'pcp.masterplan.overview',
      },
      {
        title: 'Plano Anual & Mensal',
        href: '/pcp/planejamento?tab=plano-mensal',
        icon: CalendarRange,
        permission: 'pcp.masterplan.overview',
      },
      {
        title: 'Demanda & CRM 360º',
        href: '/pcp/planejamento?tab=demanda-crm',
        icon: Briefcase,
        permission: 'pcp.masterplan.demand_crm',
      },
      {
        title: 'Aderência Prog × Real',
        href: '/pcp/planejamento?tab=aderencia',
        icon: BarChart3,
        permission: 'pcp.masterplan.adherence',
      },
      {
        title: 'Desvios & Causas',
        href: '/pcp/planejamento?tab=desvios-causas',
        icon: AlertTriangle,
        permission: 'pcp.masterplan.deviations',
      },
      {
        title: 'Forecast IA & Cenários',
        href: '/pcp/planejamento?tab=forecast-ia',
        icon: Sparkles,
        permission: 'pcp.masterplan.forecast_ai',
      },
      {
        title: 'Histórico & Versões',
        href: '/pcp/planejamento?tab=historico-versoes',
        icon: History,
        permission: 'pcp.masterplan.versions',
      },
    ],
  },
  {
    title: 'Gestão de Linhas',
    href: '/pcp/linhas',
    icon: Building2,
    badge: 'Malha',
    permission: 'pcp.masterdata.view',
    subItems: [
      {
        title: 'Cadastro de Linhas',
        href: '/pcp/linhas/cadastro',
        icon: Building2,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Mapa de Integração',
        href: '/pcp/linhas/mapa-integracao',
        icon: Compass,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Capacidades & Performance',
        href: '/pcp/linhas/capacidades',
        icon: BarChart3,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Dependências e Rotas',
        href: '/pcp/linhas/dependencias',
        icon: Layers,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Histórico de Revisões',
        href: '/pcp/linhas/historico',
        icon: History,
        permission: 'pcp.masterdata.view',
      },
    ],
  },
  {
    title: 'REUNIÃO PCP',
    href: '/pcp/reunioes',
    icon: CalendarDays,
    badge: 'Hub',
    permission: 'pcp.meeting.view',
    subItems: [
      {
        title: 'Visão Geral',
        href: '/pcp/reunioes/visao-geral',
        icon: LayoutDashboard,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Preparação da Reunião',
        href: '/pcp/reunioes/preparacao',
        icon: Sparkles,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Agenda de Reuniões',
        href: '/pcp/reunioes/agenda',
        icon: CalendarDays,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Reunião em Andamento',
        href: '/pcp/reunioes/andamento',
        icon: Activity,
        permission: 'pcp.meeting.conduct',
      },
      {
        title: 'ATAs',
        href: '/pcp/reunioes/atas',
        icon: FileText,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Pendências e Ações',
        href: '/pcp/reunioes/pendencias',
        icon: Clock,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Histórico',
        href: '/pcp/reunioes/historico',
        icon: History,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Configurações',
        href: '/pcp/reunioes/configuracoes',
        icon: Sliders,
        permission: 'pcp.meeting.view',
      },
    ],
  },
  {
    title: 'Comunicados PCP',
    href: '/pcp/comunicados',
    icon: Megaphone,
    badge: 'Diretrizes',
    permission: 'pcp.communication.view',
    subItems: [
      {
        title: 'Caixa de Comunicados',
        href: '/pcp/comunicados?tab=todos',
        icon: Inbox,
        permission: 'pcp.communication.view',
      },
      {
        title: 'Comunicados Vigentes',
        href: '/pcp/comunicados?tab=vigentes',
        icon: Megaphone,
        permission: 'pcp.communication.view',
      },
      {
        title: 'Comunicados Programados',
        href: '/pcp/comunicados?tab=programados',
        icon: Calendar,
        permission: 'pcp.communication.view',
      },
      {
        title: 'Comunicados Encerrados',
        href: '/pcp/comunicados?tab=encerrados',
        icon: History,
        permission: 'pcp.communication.view',
      },
      {
        title: 'Minha Caixa PCP',
        href: '/pcp/inbox',
        icon: Bell,
        permission: 'pcp.communication.view',
      },
    ],
  },
  {
    title: 'Análise de Carteira',
    href: '/pcp/analise-carteira',
    icon: Briefcase,
    badge: 'ZSD28C',
    permission: 'pcp.carteira.view',
    subItems: [
      {
        title: 'Carteira Geral',
        href: '/pcp/analise-carteira/geral',
        icon: LayoutDashboard,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira L1',
        href: '/pcp/analise-carteira/l1',
        icon: Layers,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira L2',
        href: '/pcp/analise-carteira/l2',
        icon: Layers,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira MTO',
        href: '/pcp/analise-carteira/mto',
        icon: PackageCheck,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira Revenda',
        href: '/pcp/analise-carteira/revenda',
        icon: ShoppingBag,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira Importado',
        href: '/pcp/analise-carteira/importado',
        icon: Globe2,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira SDC',
        href: '/pcp/analise-carteira/sdc',
        icon: Building2,
        permission: 'pcp.carteira.view',
      },
      {
        title: "KPI's - Carteira",
        href: '/pcp/analise-carteira/kpis',
        icon: LayoutDashboard,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Pedidos Cancelados',
        href: '/pcp/analise-carteira/cancelados',
        icon: XCircle,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira mínima não atingida',
        href: '/pcp/analise-carteira/carteira-minima-nao-atingida',
        icon: Scale,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Análise de FACA',
        href: '/pcp/analise-carteira/faca',
        icon: Scissors,
        badge: 'Novo',
        permission: 'pcp.faca.view',
      },
      {
        title: 'Pedidos em Carteira',
        href: '/pcp/analise-carteira/pedidos',
        icon: FileSpreadsheet,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Pedidos com Saldos Residuais',
        href: '/pcp/analise-carteira/saldos-residuais',
        icon: AlertTriangle,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
    ],
  },
  {
    title: 'GESTÃO DE MATÉRIA-PRIMA',
    href: '/pcp/gestao-materia-prima',
    icon: Boxes,
    badge: 'CICLO MP',
    permission: 'pcp.mp_opt.view',
    subItems: [
      {
        title: 'Visão Geral de MP',
        href: '/pcp/gestao-materia-prima',
        icon: LayoutDashboard,
        description: 'Painel executivo, estoque físico, previsões e alertas globais de MP',
      },
      {
        title: 'Pedidos e Recebimento de MP',
        href: '/pcp/gestao-materia-prima/pedidos-recebimento',
        icon: FileSpreadsheet,
        description: 'Necessidade, Pedidos SAP, Recebimentos Futuros (7-90d) e Estoque Futuro',
      },
      {
        title: 'Projeções de MP',
        href: '/pcp/gestao-materia-prima/projecoes-mp',
        icon: CalendarRange,
        description: 'Projeção de Ruptura diária vs Excel, Cobertura Total MP+Acabado e Simulação',
      },
      {
        title: 'Saldo e Disponibilidade por Destino',
        href: '/pcp/gestao-materia-prima/saldo-disponibilidade-destino',
        icon: Boxes,
        description: 'Visão por Lote, Depósitos, Produção Própria, Reservas e Sobras',
      },
      {
        title: 'Níveis de Estoque – Aços Especiais',
        href: '/pcp/gestao-materia-prima/niveis-estoque-acos-especiais',
        icon: Layers,
        description: 'Níveis contínuos semana/dia/turno, Pools 525kg/510kg e Fator L2',
      },
      {
        title: 'Saldo MP L1 e Previsão de Consumo',
        href: '/pcp/gestao-materia-prima/saldo-mp-l1-previsao-consumo',
        icon: Layers,
        description: 'Matriz L1, Depósitos KS/DP07/DP04, Necessidade L2 e Fornecedores',
      },
      {
        title: 'Utilização e Substituição de MP',
        href: '/pcp/gestao-materia-prima/utilizacao-substituicao-mp',
        icon: ShieldCheck,
        description: 'Substituição 1020 vs AC, Enfornamento Quente/Frio e Desvios por Ordem',
      },
      {
        title: 'Planos de Corte',
        href: '/pcp/gestao-materia-prima/planos-corte',
        icon: Scissors,
        description:
          'Estoque dimensional, Motor IA multi-cenários, Matriz de requisitos e Gêmeo 3D',
      },
      {
        title: 'Otimizar Aplicações',
        href: '/pcp/gestao-materia-prima/otimizar-aplicacoes',
        icon: RefreshCw,
        description: 'ZPP86 (modificar aplicação), ZPP88 (fora do padrão), Matriz e Projeção 3D',
      },
      {
        title: 'Aproveitamento MP fora do padrão',
        href: '/pcp/gestao-materia-prima/aproveitamento-mp-fora-do-padrao',
        icon: ShieldCheck,
        description:
          'Avaliação técnica ZPP86/ZPP88 de peça fora do padrão dimensional com sequencial AMP',
      },
      {
        title: 'Matéria-prima – Industrializador',
        href: '/pcp/gestao-materia-prima/industrializador',
        icon: Sparkles,
        description:
          'Acompanhamento Operacional, DP07/18/20, Trânsito, TB-002, Rupturas e Comunicados',
      },
      {
        title: 'Envio de MP KS → Ciafal',
        href: '/pcp/gestao-materia-prima/envio-mp-ks-ciafal',
        icon: Truck,
        description:
          'Seleção de peças para envio, Transferência 311 → DP28 e Formação de carga/Romaneio',
        badge: 'Novo',
      },
    ],
  },
  {
    title: 'Qualidade do Produto & Ensaios',
    href: '/pcp/qualidade',
    icon: Microscope,
    badge: 'US / EM',
    permission: 'pcp.quality.view',
    subItems: [
      {
        title: 'Painel de Qualidade',
        href: '/pcp/qualidade',
        icon: Microscope,
        permission: 'pcp.quality.view',
      },
      {
        title: 'Workflow de Ultrassom',
        href: '/pcp/qualidade?tab=WORKFLOW',
        icon: Sparkles,
        permission: 'pcp.quality.view',
      },
      {
        title: 'Fichas de Requisitos MTO',
        href: '/pcp/qualidade?tab=SHEETS',
        icon: FileText,
        permission: 'pcp.requirement.view',
      },
      {
        title: 'Capacidade Laboratórios',
        href: '/pcp/qualidade?tab=CAPACITY',
        icon: Cpu,
        permission: 'pcp.quality.manage',
      },
      {
        title: 'Catálogo Mestre MTS/MTO',
        href: '/pcp/qualidade?tab=CATALOG',
        icon: Layers,
        permission: 'pcp.product.quality',
      },
    ],
  },
  {
    title: 'Centros e Ficha Mestra',
    href: '/pcp/cadastros/ficha-mestre',
    icon: FileSpreadsheet,
    badge: 'SAP ECC',
    permission: 'pcp.masterdata.view',
  },
  {
    title: 'Painel de Aprovações',
    href: '/pcp/aprovacoes',
    icon: CheckCircle2,
    badge: '2 Fases',
    permission: 'pcp.approval.view',
  },
  {
    title: 'Responsáveis de Linha',
    href: '/pcp/linhas-responsaveis',
    icon: Users,
    permission: 'pcp.masterdata.view',
  },
  {
    title: 'Logs & Auditoria',
    href: '/pcp/auditoria',
    icon: History,
    permission: 'pcp.audit.view',
  },
  {
    title: 'Gestão de Acessos & RBAC',
    href: '/pcp/admin/acessos',
    icon: KeyRound,
    permission: 'pcp.admin.manage',
  },
]

export const PCPNavbar: React.FC = () => {
  return (
    <header className="min-h-14 border-b border-slate-200 bg-white px-3 sm:px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shadow-xs shrink-0 w-full max-w-full relative z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <Link to="/pcp/sequenciamento" className="flex items-center gap-2 sm:gap-3 min-w-0">
          <img
            src={logoCiafalBlue}
            alt="CIAFAL Wilson Santos"
            className="h-7 sm:h-8 w-auto object-contain shrink-0"
          />
          <div className="border-l border-slate-200 pl-2 sm:pl-3 min-w-0 hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-slate-900 text-sm truncate">
                HUB INDUSTRIAL
              </span>
              <span className="text-white font-extrabold text-[10px] bg-[#004C97] px-2 py-0.5 rounded shadow-sm border border-blue-600/30 whitespace-nowrap">
                PCP ROBOTIZADO
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono truncate">
              CIAFAL &bull; Divinópolis &bull; Contagem
            </div>
          </div>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
        <EnvironmentSelectorBadge />
        <ADSimulatorSwitcher />
      </div>
    </header>
  )
}

interface NavGroup {
  groupTitle: string
  items: {
    title: string
    href: string
    icon: React.ComponentType<{ className?: string }>
    permission?: string
    badge?: string
    subItems?: NavSubItem[]
  }[]
}

export const officialNavGroups: NavGroup[] = [
  {
    groupTitle: 'PRINCIPAL',
    items: [
      { title: 'Principal', href: '/pcp/cockpit', icon: LayoutDashboard },
      {
        title: 'Resumo Geral',
        href: '/pcp/resumo-geral',
        icon: BarChart3,
        badge: 'Novo',
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Torre de Controle',
        href: '/pcp/sequenciamento/torre-controle',
        icon: Activity,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Análise real time',
        href: '/pcp/analise-real-time',
        icon: Radio,
        permission: 'pcp.schedule.view',
      },
    ],
  },
  {
    groupTitle: 'PROGRAMAÇÃO',
    items: [
      {
        title: 'Entregas PCP',
        href: '/pcp/entregas',
        icon: PackageCheck,
        permission: 'pcp.schedule.view',
        subItems: [
          {
            title: 'Visão Geral',
            href: '/pcp/entregas',
            icon: LayoutDashboard,
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Resumo Mensal',
            href: '/pcp/entregas/resumo-mensal',
            icon: FileSpreadsheet,
            badge: 'Novo',
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Histórico de Entregas',
            href: '/pcp/entregas/historico',
            icon: History,
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Revisões',
            href: '/pcp/entregas/revisoes',
            icon: RotateCcw,
            permission: 'pcp.schedule.view',
          },
          {
            title: 'Indicadores',
            href: '/pcp/entregas/indicadores',
            icon: BarChart3,
            permission: 'pcp.schedule.view',
          },
        ],
      },
      {
        title: 'Montagem Programação',
        href: '/pcp/sequenciamento/montagem-semanal',
        icon: CalendarDays,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Programação de Parada',
        href: '/pcp/programacao/parada',
        icon: CalendarOff,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Programação de Testes',
        href: '/pcp/sequenciamento/programacao-testes',
        icon: Sparkles,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Inventário de matéria-prima',
        href: '/pcp/sequenciamento/inventario-mp',
        icon: Boxes,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Oficina de Cilindros',
        href: '/pcp/oficina-cilindros',
        icon: Wrench,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Visão Mensal',
        href: '/pcp/sequenciamento/programacao-mensal',
        icon: CalendarRange,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Cenários e Simulações',
        href: '/pcp/sequenciamento/cenarios',
        icon: Sliders,
        permission: 'pcp.schedule.simulate',
      },
      {
        title: 'Em Aprovação',
        href: '/pcp/aprovacoes',
        icon: CheckCircle2,
        permission: 'pcp.approval.view',
      },
      {
        title: 'Aprovadas',
        href: '/pcp/aprovacoes?filter=approved',
        icon: ShieldCheck,
        permission: 'pcp.approval.view',
      },
      {
        title: 'Integração SAP / Ordens',
        href: '/pcp/linhas/mapa-integracao',
        icon: Compass,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Central de Alterações & Versões',
        href: '/pcp/alteracoes',
        icon: History,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Histórico de Programações',
        href: '/pcp/sequenciamento/historico',
        icon: History,
        permission: 'pcp.schedule.view',
      },
    ],
  },
  {
    groupTitle: 'REUNIÃO PCP',
    items: [
      {
        title: 'Visão Geral',
        href: '/pcp/reunioes/visao-geral',
        icon: LayoutDashboard,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Preparação da Reunião',
        href: '/pcp/reunioes/preparacao',
        icon: Sparkles,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Agenda de Reuniões',
        href: '/pcp/reunioes/agenda',
        icon: CalendarDays,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Reunião em Andamento',
        href: '/pcp/reunioes/andamento',
        icon: Activity,
        permission: 'pcp.meeting.conduct',
      },
      {
        title: 'ATAs',
        href: '/pcp/reunioes/atas',
        icon: FileText,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Pendências e Ações',
        href: '/pcp/reunioes/pendencias',
        icon: Clock,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Histórico',
        href: '/pcp/reunioes/historico',
        icon: History,
        permission: 'pcp.meeting.view',
      },
      {
        title: 'Configurações',
        href: '/pcp/reunioes/configuracoes',
        icon: Sliders,
        permission: 'pcp.meeting.view',
      },
    ],
  },
  {
    groupTitle: 'CONTROLE DE PRODUÇÃO',
    items: [
      {
        title: 'Controle de Ordens de Produção',
        href: '/pcp/controle-producao/ordens',
        icon: ClipboardList,
        permission: 'pcp.production.view',
      },
      {
        title: 'Apontamentos',
        href: '/pcp/controle-producao/apontamentos',
        icon: ClipboardCheck,
        permission: 'pcp.production.view',
      },
      {
        title: 'Histórico de Ordens de Produção',
        href: '/pcp/controle-producao/historico',
        icon: History,
        permission: 'pcp.production.view',
      },
      {
        title: 'Análise de Ordens',
        href: '/pcp/controle-producao/analise',
        icon: ChartNoAxesCombined,
        permission: 'pcp.production.view',
      },
      {
        title: 'Pendências - COGI',
        href: '/pcp/controle-producao/cogi',
        icon: Boxes,
        permission: 'pcp.production.view',
      },
      {
        title: 'Pendências - CO1P',
        href: '/pcp/controle-producao/co1p',
        icon: FileCheck2,
        permission: 'pcp.production.view',
      },
      {
        title: 'Documentos de Referência',
        href: '/pcp/controle-producao/documentos-referencia',
        icon: FileText,
        permission: 'pcp.production.view',
      },
      {
        title: 'Check-list Fechamento',
        href: '/pcp/controle-producao/checklist-fechamento',
        icon: CheckSquare,
        badge: 'Novo',
        permission: 'pcp.production.view',
      },
      {
        title: 'Indicadores do Controle',
        href: '/pcp/controle-producao/indicadores',
        icon: BarChart3,
        badge: 'Novo',
        permission: 'pcp.production.view',
      },
      {
        title: 'Dados IBGE',
        href: '/pcp/controle-producao/dados-ibge',
        icon: Database,
        permission: 'pcp.production.view',
      },
      {
        title: 'Movimentações Lote',
        href: '/pcp/controle-producao/movimentacoes-lote',
        icon: Boxes,
        badge: 'Novo',
        permission: 'pcp.batch_movements.view',
      },
      {
        title: 'Saldos Residuais',
        href: '/pcp/controle-producao/saldos-residuais',
        icon: Layers,
        badge: 'Novo',
        permission: 'pcp.residual_balances.view',
      },
    ],
  },
  {
    groupTitle: 'EXECUÇÃO',
    items: [
      {
        title: 'Acompanhamento',
        href: '/pcp/sequenciamento/operacional',
        icon: PlayCircle,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Motor de Regras & Setup',
        href: '/pcp/regras',
        icon: Cpu,
        permission: 'pcp.rules.view',
      },
      {
        title: 'Previsto x Realizado',
        href: '/pcp/sequenciamento/eficiencia/assertividade',
        icon: BarChart3,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Análise de Desvios',
        href: '/pcp/planejamento?tab=desvios-causas',
        icon: AlertTriangle,
        permission: 'pcp.masterplan.deviations',
      },
    ],
  },
  {
    groupTitle: 'ANÁLISE DE CARTEIRA',
    items: [
      {
        title: 'Carteira Geral',
        href: '/pcp/analise-carteira/geral',
        icon: LayoutDashboard,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira L1',
        href: '/pcp/analise-carteira/l1',
        icon: Layers,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira L2',
        href: '/pcp/analise-carteira/l2',
        icon: Layers,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira MTO',
        href: '/pcp/analise-carteira/mto',
        icon: PackageCheck,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira Revenda',
        href: '/pcp/analise-carteira/revenda',
        icon: ShoppingBag,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira Importado',
        href: '/pcp/analise-carteira/importado',
        icon: Globe2,
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira SDC',
        href: '/pcp/analise-carteira/sdc',
        icon: Building2,
        permission: 'pcp.carteira.view',
      },
      {
        title: "KPI's - Carteira",
        href: '/pcp/analise-carteira/kpis',
        icon: LayoutDashboard,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Pedidos Cancelados',
        href: '/pcp/analise-carteira/cancelados',
        icon: XCircle,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Carteira mínima não atingida',
        href: '/pcp/analise-carteira/carteira-minima-nao-atingida',
        icon: Scale,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Análise de FACA',
        href: '/pcp/analise-carteira/faca',
        icon: Scissors,
        badge: 'Novo',
        permission: 'pcp.faca.view',
      },
      {
        title: 'Pedidos em Carteira',
        href: '/pcp/analise-carteira/pedidos',
        icon: FileSpreadsheet,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
      {
        title: 'Pedidos com Saldos Residuais',
        href: '/pcp/analise-carteira/saldos-residuais',
        icon: AlertTriangle,
        badge: 'Novo',
        permission: 'pcp.carteira.view',
      },
    ],
  },
  {
    groupTitle: 'GESTÃO INDUSTRIALIZADOR',
    items: [
      {
        title: 'Visão Consolidada',
        href: '/pcp/gestao-industrializador',
        icon: LayoutDashboard,
        permission: 'pcp.view',
      },
      {
        title: '1. Gestão de MP',
        href: '/pcp/gestao-industrializador/mp',
        icon: Boxes,
        permission: 'pcp.view',
      },
      {
        title: '2. Análise de Carteira',
        href: '/pcp/gestao-industrializador/carteira',
        icon: Briefcase,
        permission: 'pcp.view',
      },
      {
        title: '3. Sequenciamento P x R',
        href: '/pcp/gestao-industrializador/sequenciamento',
        icon: GitPullRequest,
        permission: 'pcp.view',
      },
      {
        title: '4. Estoque Industrializados',
        href: '/pcp/gestao-industrializador/estoque',
        icon: Warehouse,
        permission: 'pcp.view',
      },
      {
        title: '5. Relatórios de E-mail',
        href: '/pcp/gestao-industrializador/relatorios-email',
        icon: Mail,
        permission: 'pcp.view',
      },
    ],
  },
  {
    groupTitle: 'HISTÓRICO ESTOQUE',
    items: [
      {
        title: 'Consulta Histórica',
        href: '/pcp/historico-estoque/consulta',
        icon: TableProperties,
        permission: 'pcp.stock_history.view',
      },
      {
        title: 'Evolução de Estoque',
        href: '/pcp/historico-estoque/evolucao',
        icon: LineChartIcon,
        permission: 'pcp.stock_history.view',
      },
      {
        title: 'Análise de IA',
        href: '/pcp/historico-estoque/ia',
        icon: Sparkles,
        permission: 'pcp.stock_history.ia',
      },
      {
        title: 'Parametrização',
        href: '/pcp/historico-estoque/parametrizacao',
        icon: SlidersHorizontal,
        permission: 'pcp.stock_history.params',
      },
    ],
  },
  {
    groupTitle: 'GESTÃO DE MP',
    items: [
      {
        title: 'Visão Geral de MP',
        href: '/pcp/gestao-materia-prima',
        icon: LayoutDashboard,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Pedidos e Recebimento de MP',
        href: '/pcp/gestao-materia-prima/pedidos-recebimento',
        icon: FileSpreadsheet,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Projeções de MP',
        href: '/pcp/gestao-materia-prima/projecoes-mp',
        icon: CalendarRange,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Saldo e Disponibilidade por Destino',
        href: '/pcp/gestao-materia-prima/saldo-disponibilidade-destino',
        icon: Boxes,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Níveis de Estoque – Aços Especiais',
        href: '/pcp/gestao-materia-prima/niveis-estoque-acos-especiais',
        icon: Layers,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Saldo MP L1 e Previsão de Consumo',
        href: '/pcp/gestao-materia-prima/saldo-mp-l1-previsao-consumo',
        icon: Layers,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Utilização e Substituição de MP',
        href: '/pcp/gestao-materia-prima/utilizacao-substituicao-mp',
        icon: ShieldCheck,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Planos de Corte',
        href: '/pcp/gestao-materia-prima/planos-corte',
        icon: Scissors,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Otimizar Aplicações',
        href: '/pcp/gestao-materia-prima/otimizar-aplicacoes',
        icon: RefreshCw,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Aproveitamento MP fora do padrão',
        href: '/pcp/gestao-materia-prima/aproveitamento-mp-fora-do-padrao',
        icon: ShieldCheck,
        permission: 'pcp.mp_out_of_standard.view',
      },
      {
        title: 'Matéria-prima – Industrializador',
        href: '/pcp/gestao-materia-prima/industrializador',
        icon: Building2,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'Matéria-prima – Sidercentro',
        href: '/pcp/gestao-materia-prima/sidercentro',
        icon: Building2,
        permission: 'pcp.mp_opt.view',
      },
      {
        title: 'MP e Fornecedores',
        href: '/pcp/estoques?tab=materia-prima',
        icon: Boxes,
        permission: 'pcp.inventory.raw_material',
      },
    ],
  },
  {
    groupTitle: 'CADASTROS',
    items: [
      {
        title: 'Centros e Ficha Mestra',
        href: '/pcp/cadastros/ficha-mestre',
        icon: Factory,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Hierarquia das Linhas',
        href: '/pcp/cadastros/hierarquia',
        icon: Network,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Rotas de Produção',
        href: '/pcp/cadastros/rotas',
        icon: Route,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Matriz de Setup',
        href: '/pcp/cadastros/matriz-setup',
        icon: Sliders,
        permission: 'pcp.rules.view',
      },
      {
        title: 'Produtividade Padrão',
        href: '/pcp/cadastros/produtividade',
        icon: Gauge,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Paradas Programadas',
        href: '/pcp/cadastros/paradas-programadas',
        icon: CalendarOff,
        permission: 'pcp.rules.view',
      },
      {
        title: 'Parâmetros de Programação',
        href: '/pcp/cadastros/parametros-programacao',
        icon: SlidersHorizontal,
        permission: 'pcp.masterdata.view',
      },
      {
        title: 'Validação de Cadastro SAP',
        href: '/pcp/cadastros/validacao-sap',
        icon: ShieldCheck,
        permission: 'pcp.masterdata.view',
      },
    ],
  },
  {
    groupTitle: 'RELATÓRIOS',
    items: [
      {
        title: 'Indicadores PCP',
        href: '/pcp/relatorios/indicadores',
        icon: BarChart3,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Controle de Ações dos Indicadores',
        href: '/pcp/relatorios/controle-acoes',
        icon: ListChecks,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Dashboard de Indicadores PCP',
        href: '/pcp/relatorios/dashboard-indicadores',
        icon: LayoutDashboard,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Simulações',
        href: '/pcp/relatorios/simulacoes',
        icon: Layers,
        permission: 'pcp.schedule.view',
      },
      {
        title: 'Capacidade',
        href: '/pcp/planejamento?tab=aderencia',
        icon: BarChart3,
        permission: 'pcp.masterplan.adherence',
      },
      {
        title: 'MP & Estoque Projetado',
        href: '/pcp/estoques?tab=cobertura',
        icon: Layers,
        permission: 'pcp.inventory.coverage',
      },
      {
        title: 'Carteira & Atendimento',
        href: '/pcp/sequenciamento/carteira',
        icon: Briefcase,
        permission: 'pcp.schedule.view',
      },
    ],
  },
  {
    groupTitle: 'INTEGRAÇÕES & GOVERNANÇA',
    items: [
      {
        title: 'Integrações PCP',
        href: '/pcp/integracoes',
        icon: Network,
        permission: 'pcp.integrations.view',
      },
      {
        title: 'Monitor de Eventos',
        href: '/pcp/integracoes/monitor',
        icon: Activity,
        permission: 'pcp.integrations.view',
      },
      {
        title: 'Qualidade dos Dados PCP',
        href: '/pcp/qualidade-dados',
        icon: ShieldCheck,
        permission: 'pcp.audit.view',
      },
      {
        title: 'Status de Homologação',
        href: '/pcp/status-homologacao',
        icon: Layers,
        permission: 'pcp.audit.view',
      },
      {
        title: 'Motivos & Justificativas',
        href: '/pcp/motivos-justificativas',
        icon: HelpCircle,
        permission: 'pcp.audit.view',
      },
      {
        title: 'Logs & Auditoria',
        href: '/pcp/auditoria',
        icon: History,
        permission: 'pcp.audit.view',
      },
      {
        title: 'Configurações & Acessos',
        href: '/pcp/admin/acessos',
        icon: KeyRound,
        permission: 'pcp.admin.manage',
      },
    ],
  },
]

export const PCPSidebar: React.FC = () => {
  const location = useLocation()

  // Estado de expansão dos grupos colapsáveis:
  // (a) Grupo "PRINCIPAL" EXPANDIDO POR PADRÃO (false no collapsedGroups) para garantir visualização imediata da página principal
  // (b) Grupo "INTEGRAÇÕES & GOVERNANÇA" EXPANDIDO POR PADRÃO (false no collapsedGroups)
  // (c) Grupo "CONTROLE DE PRODUÇÃO" EXPANDIDO POR PADRÃO se estiver em rota /pcp/controle-producao, /pcp/producao ou /controle-producao
  // (d) Auto-expandir qualquer grupo que contenha a rota ativa
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    const currentPath = window.location?.pathname || ''
    officialNavGroups.forEach((g) => {
      const isPrincipal = g.groupTitle === 'PRINCIPAL'
      const isProducaoRoute =
        g.groupTitle === 'CONTROLE DE PRODUÇÃO' &&
        (currentPath.startsWith('/pcp/controle-producao') ||
          currentPath.startsWith('/pcp/producao') ||
          currentPath.startsWith('/controle-producao'))
      const isProgramacaoRoute =
        g.groupTitle === 'PROGRAMAÇÃO' &&
        (currentPath.startsWith('/pcp/programacao/parada') ||
          currentPath.startsWith('/pcp/programacao') ||
          currentPath.startsWith('/pcp/sequenciamento') ||
          currentPath.startsWith('/pcp/entregas'))
      const isIndustrializadorRoute =
        g.groupTitle === 'GESTÃO INDUSTRIALIZADOR' &&
        currentPath.startsWith('/pcp/gestao-industrializador')
      const isStockHistoryRoute =
        g.groupTitle === 'HISTÓRICO ESTOQUE' && currentPath.startsWith('/pcp/historico-estoque')
      // Auto-expansão do grupo CADASTROS quando currentPath.startsWith('/pcp/cadastros')
      const isCadastrosRoute =
        g.groupTitle === 'CADASTROS' && currentPath.startsWith('/pcp/cadastros')
      // "INTEGRAÇÕES & GOVERNANÇA" expandido por padrão ou se estiver em rota interna do grupo
      const isReuniaoRoute =
        g.groupTitle === 'REUNIÃO PCP' && currentPath.startsWith('/pcp/reunioes')
      const isRelatoriosRoute =
        g.groupTitle === 'RELATÓRIOS' &&
        (currentPath.startsWith('/pcp/relatorios') || currentPath.startsWith('/pcp/simulacoes'))
      // "INTEGRAÇÕES & GOVERNANÇA" expandido por padrão ou se estiver em rota interna do grupo
      const isGovernanceRoute =
        g.groupTitle === 'INTEGRAÇÕES & GOVERNANÇA' &&
        (currentPath.startsWith('/pcp/auditoria') ||
          currentPath.startsWith('/pcp/motivos') ||
          currentPath.startsWith('/pcp/integracoes') ||
          (currentPath.startsWith('/pcp/configuracoes') &&
            !currentPath.startsWith('/pcp/reunioes/configuracoes')) ||
          currentPath.startsWith('/pcp/admin/acessos') ||
          currentPath.startsWith('/pcp/status-homologacao') ||
          currentPath.startsWith('/pcp/qualidade-dados'))

      if (
        isPrincipal ||
        g.groupTitle === 'INTEGRAÇÕES & GOVERNANÇA' ||
        isGovernanceRoute ||
        isProducaoRoute ||
        isCadastrosRoute ||
        isProgramacaoRoute ||
        isIndustrializadorRoute ||
        isStockHistoryRoute ||
        isReuniaoRoute ||
        isRelatoriosRoute
      ) {
        initial[g.groupTitle] = false
      } else {
        initial[g.groupTitle] = true
      }
    })
    return initial
  })

  const toggleGroup = (groupTitle: string) => {
    const normalizedKey = groupTitle.trim().toUpperCase()
    const isGov = normalizedKey.includes('INTEGRAÇÕES') || normalizedKey.includes('GOVERNANÇA')
    const isProducao =
      normalizedKey.includes('CONTROLE DE PRODUÇÃO') || normalizedKey.includes('PRODUÇÃO')

    const key = isGov
      ? 'INTEGRAÇÕES & GOVERNANÇA'
      : isProducao
        ? 'CONTROLE DE PRODUÇÃO'
        : groupTitle

    setCollapsedGroups((prev) => {
      const current = prev[key] ?? (isGov ? false : true)
      return {
        ...prev,
        [key]: !current,
        ...(isGov
          ? { 'INTEGRAÇÕES & GOVERNANÇA': !current, 'Integrações & Governança': !current }
          : {}),
        ...(isProducao
          ? { 'CONTROLE DE PRODUÇÃO': !current, 'Controle de Produção': !current }
          : {}),
      }
    })
  }

  // Auto-expandir o grupo do menu que contém a rota ativa
  // Suporte a rotas internas de governança (ex: /pcp/auditoria, /pcp/motivos, /pcp/motivos-justificativas, /pcp/integracoes, /pcp/configuracoes, /pcp/admin/acessos)
  useEffect(() => {
    officialNavGroups.forEach((group) => {
      const hasActiveItem = group.items.some((item) => {
        const itemCleanHref = item.href.split('?')[0]
        if (location.pathname === item.href || location.pathname === itemCleanHref) return true
        if (itemCleanHref !== '/pcp' && location.pathname.startsWith(itemCleanHref)) return true

        // Casos especiais de alias para INTEGRAÇÕES & GOVERNANÇA
        if (group.groupTitle === 'INTEGRAÇÕES & GOVERNANÇA') {
          if (
            (itemCleanHref.includes('motivos') && location.pathname.startsWith('/pcp/motivos')) ||
            (itemCleanHref.includes('auditoria') &&
              location.pathname.startsWith('/pcp/auditoria')) ||
            (itemCleanHref.includes('integracoes') &&
              location.pathname.startsWith('/pcp/integracoes')) ||
            (itemCleanHref.includes('acessos') &&
              (location.pathname.startsWith('/pcp/admin') ||
                (location.pathname.startsWith('/pcp/configuracoes') &&
                  !location.pathname.startsWith('/pcp/reunioes/configuracoes')))) ||
            (itemCleanHref.includes('homologacao') &&
              location.pathname.startsWith('/pcp/status-homologacao')) ||
            (itemCleanHref.includes('qualidade-dados') &&
              location.pathname.startsWith('/pcp/qualidade-dados'))
          ) {
            return true
          }
        }

        return false
      })

      // Se a rota for interna de governança direta (/pcp/motivos, /pcp/configuracoes, etc.), força expansão
      const isGovernanceDirect =
        group.groupTitle === 'INTEGRAÇÕES & GOVERNANÇA' &&
        (location.pathname.startsWith('/pcp/auditoria') ||
          location.pathname.startsWith('/pcp/motivos') ||
          location.pathname.startsWith('/pcp/justificativas') ||
          location.pathname.startsWith('/pcp/integracoes') ||
          (location.pathname.startsWith('/pcp/configuracoes') &&
            !location.pathname.startsWith('/pcp/reunioes/configuracoes')) ||
          location.pathname.startsWith('/pcp/admin/acessos') ||
          location.pathname.startsWith('/pcp/status-homologacao') ||
          location.pathname.startsWith('/pcp/qualidade-dados'))

      // Se a rota for de Controle de Produção (/pcp/controle-producao, /pcp/producao ou /controle-producao), força expansão
      const isProducaoDirect =
        group.groupTitle === 'CONTROLE DE PRODUÇÃO' &&
        (location.pathname.startsWith('/pcp/controle-producao') ||
          location.pathname.startsWith('/pcp/producao') ||
          location.pathname.startsWith('/controle-producao'))

      // Se a rota for do grupo CADASTROS (/pcp/cadastros), força expansão
      const isCadastrosDirect =
        group.groupTitle === 'CADASTROS' && location.pathname.startsWith('/pcp/cadastros')

      // Se a rota for do grupo REUNIÃO PCP (/pcp/reunioes), força expansão
      const isReuniaoDirect =
        group.groupTitle === 'REUNIÃO PCP' && location.pathname.startsWith('/pcp/reunioes')

      // Se a rota for do grupo RELATÓRIOS (/pcp/relatorios, /pcp/simulacoes), força expansão
      const isRelatoriosDirect =
        group.groupTitle === 'RELATÓRIOS' &&
        (location.pathname.startsWith('/pcp/relatorios') ||
          location.pathname.startsWith('/pcp/simulacoes'))

      // Se a rota for do grupo PROGRAMAÇÃO (/pcp/programacao/parada, etc.), força expansão
      const isProgramacaoDirect =
        group.groupTitle === 'PROGRAMAÇÃO' &&
        (location.pathname.startsWith('/pcp/programacao/parada') ||
          location.pathname.startsWith('/pcp/programacao') ||
          location.pathname.startsWith('/pcp/sequenciamento') ||
          location.pathname.startsWith('/pcp/entregas'))

      if (
        hasActiveItem ||
        isGovernanceDirect ||
        isProducaoDirect ||
        isCadastrosDirect ||
        isProgramacaoDirect ||
        isReuniaoDirect ||
        isRelatoriosDirect
      ) {
        setCollapsedGroups((prev) => {
          if (prev[group.groupTitle]) {
            return { ...prev, [group.groupTitle]: false }
          }
          return prev
        })
      }
    })
  }, [location.pathname, location.search])

  return (
    <aside
      data-testid="pcp-sidebar"
      aria-label="Navegação Principal PCP"
      className="w-[230px] min-w-[230px] max-w-[230px] bg-white text-slate-600 hidden md:flex flex-col shrink-0 h-full border-r border-slate-200 select-none shadow-xs z-20"
    >
      {/* Topo do menu lateral institucional */}
      <div className="px-3.5 py-3 border-b border-slate-200 bg-slate-50/60 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#004C97] ring-2 ring-[#004C97]/30 shrink-0" />
          <span className="font-black text-xs tracking-wider text-slate-900 uppercase truncate">
            PCP ROBOTIZADO
          </span>
        </div>
        <div className="text-[10px] text-slate-500 font-mono mt-0.5 pl-4 truncate">
          CIAFAL • Divinópolis &bull; Contagem
        </div>
      </div>

      {/* Itens agrupados compactos */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar p-2 space-y-2 text-xs h-auto min-h-0">
        {officialNavGroups.map((group) => {
          // Por padrão todos iniciam contraídos (true)
          const isCollapsed = collapsedGroups[group.groupTitle] ?? true

          return (
            <div
              key={group.groupTitle}
              className="space-y-0.5 border-b border-slate-100/60 pb-1.5 last:border-0"
            >
              <div
                data-testid={`nav-group-header-${group.groupTitle}`}
                onClick={() => toggleGroup(group.groupTitle)}
                className="px-2 py-1.5 text-[9px] font-black tracking-widest uppercase flex items-center justify-between select-none cursor-pointer text-slate-700 hover:text-[#004C97] hover:bg-slate-100/70 rounded transition-colors group"
                role="button"
                aria-expanded={!isCollapsed}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    toggleGroup(group.groupTitle)
                  }
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {group.groupTitle === 'PRINCIPAL' && (
                    <LayoutDashboard className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'PROGRAMAÇÃO' && (
                    <CalendarDays className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'REUNIÃO PCP' && (
                    <Users className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'CONTROLE DE PRODUÇÃO' && (
                    <Activity className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'EXECUÇÃO' && (
                    <PlayCircle className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'ANÁLISE DE CARTEIRA' && (
                    <Briefcase className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'GESTÃO INDUSTRIALIZADOR' && (
                    <Building2 className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'GESTÃO DE MP' && (
                    <Boxes className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'CADASTROS' && (
                    <Database className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'RELATÓRIOS' && (
                    <BarChart3 className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'INTEGRAÇÕES & GOVERNANÇA' && (
                    <Network className="w-3 h-3 text-[#004C97] shrink-0" />
                  )}
                  {group.groupTitle === 'CONTROLE DE PRODUÇÃO' ? (
                    <span
                      className="truncate text-slate-700 hover:text-[#004C97]"
                      title="Expandir Controle de Produção"
                    >
                      {group.groupTitle}
                    </span>
                  ) : (
                    <span className="truncate">{group.groupTitle}</span>
                  )}
                </div>
                <span className="text-slate-400 shrink-0 ml-1">
                  {isCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[#004C97]" />
                  )}
                </span>
              </div>

              {!isCollapsed && (
                <div
                  data-testid={`nav-group-items-${group.groupTitle}`}
                  className="space-y-0.5 pl-0.5 h-auto min-h-fit opacity-100 visible"
                >
                  {group.items.map((item) => {
                    const ItemIcon = item.icon || LayoutDashboard
                    // Identifica seleção ativa
                    const isSelected =
                      item.href === '/pcp/cockpit'
                        ? location.pathname === '/' ||
                          location.pathname === '/pcp/cockpit' ||
                          location.pathname === '/pcp/principal' ||
                          location.pathname === '/pcp' ||
                          location.pathname === '/pcp-robotizado' ||
                          location.pathname === '/pcp-robotizado/cockpit'
                        : item.href === '/pcp/programacao/parada'
                          ? location.pathname === '/pcp/programacao/parada' ||
                            location.pathname.startsWith('/pcp/programacao/parada') ||
                            location.pathname === '/pcp/parada' ||
                            location.pathname === '/programacao/parada'
                          : item.href === '/pcp/sequenciamento/inventario-mp'
                            ? location.pathname === '/pcp/sequenciamento/inventario-mp' ||
                              location.pathname.startsWith('/pcp/sequenciamento/inventario-mp/') ||
                              location.pathname === '/pcp/inventario-mp' ||
                              location.pathname === '/inventario-mp'
                            : item.href === '/pcp/entregas'
                              ? (location.pathname === '/pcp/entregas' ||
                                  location.pathname.startsWith('/pcp/entregas/') ||
                                  location.pathname.startsWith('/entregas')) &&
                                !location.pathname.includes('inventario-mp')
                              : item.href === '/pcp/sequenciamento/programacao-testes'
                                ? location.pathname.includes('programacao-testes') ||
                                  location.pathname.includes('test-programming')
                                : item.href === '/pcp/oficina-cilindros' ||
                                    item.href === '/oficina-cilindros'
                                  ? location.pathname.includes('oficina-cilindros')
                                  : item.href === '/pcp/sequenciamento/montagem-semanal'
                                    ? (location.pathname.includes('montagem-semanal') ||
                                        location.pathname.includes('programacao-semanal')) &&
                                      !location.pathname.includes('programacao-mensal') &&
                                      !location.pathname.includes('oficina-cilindros') &&
                                      !location.pathname.includes('inventario-mp')
                                    : item.href === '/pcp/sequenciamento/programacao-mensal'
                                      ? location.pathname.includes('programacao-mensal')
                                      : item.href === '/pcp/analise-carteira/geral'
                                        ? location.pathname === '/pcp/analise-carteira/geral' ||
                                          location.pathname === '/pcp/analise-carteira' ||
                                          location.pathname === '/pcp/analise-carteira/'
                                        : item.href === '/pcp/analise-carteira/l1'
                                          ? location.pathname === '/pcp/analise-carteira/l1'
                                          : item.href === '/pcp/analise-carteira/l2'
                                            ? location.pathname === '/pcp/analise-carteira/l2'
                                            : item.href === '/pcp/analise-carteira/mto'
                                              ? location.pathname === '/pcp/analise-carteira/mto'
                                              : item.href === '/pcp/analise-carteira/revenda'
                                                ? location.pathname ===
                                                  '/pcp/analise-carteira/revenda'
                                                : item.href === '/pcp/analise-carteira/importado'
                                                  ? location.pathname ===
                                                    '/pcp/analise-carteira/importado'
                                                  : item.href === '/pcp/analise-carteira/sdc'
                                                    ? location.pathname ===
                                                      '/pcp/analise-carteira/sdc'
                                                    : item.href === '/pcp/analise-carteira/kpis'
                                                      ? location.pathname ===
                                                        '/pcp/analise-carteira/kpis'
                                                      : item.href ===
                                                          '/pcp/analise-carteira/carteira-minima-nao-atingida'
                                                        ? location.pathname ===
                                                            '/pcp/analise-carteira/carteira-minima-nao-atingida' ||
                                                          location.pathname.startsWith(
                                                            '/pcp/analise-carteira/carteira-minima',
                                                          )
                                                        : item.href === '/pcp/analise-carteira/faca'
                                                          ? location.pathname ===
                                                              '/pcp/analise-carteira/faca' ||
                                                            location.pathname.startsWith(
                                                              '/pcp/analise-carteira/faca',
                                                            )
                                                          : item.href ===
                                                              '/pcp/analise-carteira/cancelados'
                                                            ? location.pathname ===
                                                                '/pcp/analise-carteira/cancelados' ||
                                                              location.pathname.startsWith(
                                                                '/pcp/pedidos-cancelados',
                                                              )
                                                            : item.href ===
                                                                '/pcp/motivos-justificativas'
                                                              ? location.pathname.startsWith(
                                                                  '/pcp/motivos',
                                                                ) ||
                                                                location.pathname.startsWith(
                                                                  '/pcp/justificativas',
                                                                )
                                                              : item.href === '/pcp/admin/acessos'
                                                                ? location.pathname.startsWith(
                                                                    '/pcp/admin',
                                                                  ) ||
                                                                  (location.pathname.startsWith(
                                                                    '/pcp/configuracoes',
                                                                  ) &&
                                                                    !location.pathname.startsWith(
                                                                      '/pcp/reunioes/configuracoes',
                                                                    ))
                                                                : item.href ===
                                                                    '/pcp/relatorios/simulacoes'
                                                                  ? location.pathname ===
                                                                      '/pcp/relatorios/simulacoes' ||
                                                                    location.pathname.startsWith(
                                                                      '/pcp/relatorios/simulacoes',
                                                                    ) ||
                                                                    location.pathname ===
                                                                      '/pcp/simulacoes' ||
                                                                    location.pathname.startsWith(
                                                                      '/pcp/simulacoes',
                                                                    )
                                                                  : group.groupTitle === 'CADASTROS'
                                                                    ? location.pathname ===
                                                                      item.href
                                                                    : location.pathname ===
                                                                        item.href ||
                                                                      (item.href.includes('?') &&
                                                                        location.pathname +
                                                                          location.search ===
                                                                          item.href)

                    const isProducaoChild = group.groupTitle === 'CONTROLE DE PRODUÇÃO'

                    const navLink = (
                      <Link
                        key={item.title}
                        to={item.href}
                        title={item.title}
                        className={`flex items-center gap-2 py-1.5 rounded text-[11px] font-medium leading-tight transition-colors relative ${
                          isProducaoChild ? 'pl-6 pr-2.5' : 'px-2.5'
                        } ${
                          isSelected
                            ? 'bg-blue-50/90 text-[#004C97] font-bold shadow-2xs border-l-2 border-[#004C97]'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <ItemIcon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? 'text-[#004C97]' : 'text-slate-500'
                          }`}
                        />
                        <span
                          className={`flex-1 ${
                            isProducaoChild
                              ? 'whitespace-normal break-words text-[11px]'
                              : 'truncate'
                          }`}
                          title={item.title}
                        >
                          {item.title}
                        </span>
                      </Link>
                    )

                    // Fallback à prova de falha: se o grupo pai "CONTROLE DE PRODUÇÃO" está expandido pelo usuário,
                    // os 4 subitens operacionais essenciais NUNCA podem ser suprimidos individualmente.
                    // Eles herdam a autorização do grupo pai para eliminar de vez a anomalia "pai expande mas filhos somem".
                    if (isProducaoChild) {
                      return navLink
                    }

                    if (item.permission) {
                      return (
                        <Can key={item.title} permission={item.permission}>
                          {navLink}
                        </Can>
                      )
                    }

                    return navLink
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}

export const PCPNavigation: React.FC = () => {
  return <PCPSidebar />
}
export default PCPNavigation
