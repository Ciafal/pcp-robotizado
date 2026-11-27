import React, { useEffect, useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import {
  StockHistoryFilterState,
  StockHistoryKPIs,
  StockHistorySnapshotRecord,
  StockHistoryParamRecord,
} from '../../types/pcp-stock-history'
import {
  fetchStockHistorySnapshots,
  calculateStockHistoryKPIs,
  buildMatrizHierarquia,
  triggerSapStockCapture,
  getStockHistoryParameters,
} from '../../services/pcp-stock-history-service'
import { StockHistoryFilterBar } from '../../components/pcp-stock-history/StockHistoryFilterBar'
import { StockHistoryCardsGrid } from '../../components/pcp-stock-history/StockHistoryCardsGrid'
import { StockHistoryTable } from '../../components/pcp-stock-history/StockHistoryTable'
import { StockCardDrilldownModal } from '../../components/pcp-stock-history/StockCardDrilldownModal'
import { StockTwoDatesComparisonModal } from '../../components/pcp-stock-history/StockTwoDatesComparisonModal'
import { StockExportModal } from '../../components/pcp-stock-history/StockExportModal'
import { StockSaveQueryModal } from '../../components/pcp-stock-history/StockSaveQueryModal'
import {
  History,
  RotateCw,
  GitCompare,
  Share2,
  BookmarkPlus,
  Table as TableIcon,
  Maximize2,
  Minimize2,
  Layers,
  Database,
  Sparkles,
  AlertCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from '../../hooks/use-toast'

export const StockHistoryConsultaPage: React.FC = () => {
  const navigate = useNavigate()

  // Estados de Filtros e Visão
  const [filtros, setFiltros] = useState<StockHistoryFilterState>({
    empresa: 'TODAS',
    centro: 'TODOS',
    linha_producao: 'TODOS',
    deposito: 'TODOS',
    grupo_estoque: 'TODOS',
    proprietario: 'TODOS',
    terceiro: 'TODOS',
    tipo_material: 'TODOS',
    classificacao: 'TODAS',
    familia: 'TODAS',
    codigo_sap: '',
    descricao_material: '',
    situacao_estoque: 'TODAS',
    data_inicial: '2026-01-01',
    data_final: '2026-04-10',
    datas_especificas: [],
    ano: '2026',
    mes: 'TODOS',
    unidade_medida: 't',
    periodicidade: 'MENSAL',
    criterio_consolidacao: 'FECHAMENTO',
  })

  const [visao, setVisao] = useState<'SINTETICA' | 'ANALITICA'>('SINTETICA')
  const [searchTerm, setSearchTerm] = useState('')
  const [isFullScreen, setIsFullScreen] = useState(false)

  // Estados de Dados
  const [loading, setLoading] = useState(true)
  const [refreshingSap, setRefreshingSap] = useState(false)
  const [snapshots, setSnapshots] = useState<StockHistorySnapshotRecord[]>([])
  const [params, setParams] = useState<StockHistoryParamRecord[]>([])

  // Modais
  const [drilldownKey, setDrilldownKey] = useState<string | null>(null)
  const [drilldownTitle, setDrilldownTitle] = useState('Indicador')
  const [compareModalOpen, setCompareModalOpen] = useState(false)
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [saveQueryModalOpen, setSaveQueryModalOpen] = useState(false)

  // Carga de dados
  const loadData = async () => {
    setLoading(true)
    try {
      const [snapRes, paramRes] = await Promise.all([
        fetchStockHistorySnapshots(filtros),
        getStockHistoryParameters(),
      ])
      setSnapshots(snapRes)
      setParams(paramRes)
    } catch (err: any) {
      console.error('Erro ao carregar dados do histórico:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [filtros])

  // Disparo manual de captura SAP
  const handleRefreshSap = async () => {
    setRefreshingSap(true)
    try {
      const res = await triggerSapStockCapture({
        centro: filtros.centro !== 'TODOS' ? filtros.centro : undefined,
      })
      toast({
        title: 'Status da Integração SAP',
        description: res.mensagem || res.error || 'Solicitação registrada.',
      })
      await loadData()
    } catch (err: any) {
      toast({
        title: 'Falha na captura SAP',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setRefreshingSap(false)
    }
  }

  // Matriz hierárquica e KPIs calculados
  const matriz = useMemo(() => {
    return buildMatrizHierarquia(
      snapshots,
      params,
      filtros.datas_especificas && filtros.datas_especificas.length > 0
        ? filtros.datas_especificas
        : [],
    )
  }, [snapshots, params, filtros.datas_especificas])

  const kpis: StockHistoryKPIs = useMemo(() => {
    return calculateStockHistoryKPIs(matriz)
  }, [matriz])

  const cardTitles: Record<string, string> = {
    estoque_total: 'Estoque Total',
    estoque_ciafal: 'Estoque Ciafal',
    estoque_terceiros: 'Estoque Ciafal / Terceiros',
    estoque_arcelor: 'Estoque Arcelor',
    estoque_vallourec: 'Estoque Vallourec',
    estoque_livre: 'Utilização Livre',
    estoque_bloqueado: 'Estoque Bloqueado',
    estoque_cq: 'Em Controle de Qualidade',
    estoque_transito: 'Em Trânsito e TE',
  }

  return (
    <div
      className={`p-4 md:p-6 space-y-5 bg-slate-50 min-h-dvh ${isFullScreen ? 'fixed inset-0 z-50 bg-white overflow-auto p-4' : ''}`}
    >
      {/* Cabeçalho da Página */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-[#004c97] text-white">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Consulta Histórica de Estoque
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-[#004c97] tracking-normal">
                  ANO 2026
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                PCP Robotizado • Matriz oficial de estoque com hierarquia Ciafal, Terceiros, Arcelor
                e Vallourec
              </p>
            </div>
          </div>
        </div>

        {/* Barra de Ações Rápidas */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Atualizar SAP */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshSap}
            disabled={refreshingSap}
            className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
            title="Solicita snapshot e leitura de posições SAP"
          >
            <RotateCw
              className={`w-3.5 h-3.5 mr-1.5 text-blue-600 ${refreshingSap ? 'animate-spin' : ''}`}
            />
            {refreshingSap ? 'Consultando SAP...' : 'Atualizar dados SAP'}
          </Button>

          {/* Comparativo 2 Datas */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCompareModalOpen(true)}
            className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
          >
            <GitCompare className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            Comparativo 2 Datas
          </Button>

          {/* Exportar */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExportModalOpen(true)}
            className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
          >
            <Share2 className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            Exportar / Compartilhar
          </Button>

          {/* Salvar Consulta */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSaveQueryModalOpen(true)}
            className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
          >
            <BookmarkPlus className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
            Salvar Consulta
          </Button>

          {/* Atalho IA */}
          <Button
            variant="default"
            size="sm"
            onClick={() => navigate('/pcp/historico-estoque/ia')}
            className="h-8 text-xs font-semibold bg-[#004c97] hover:bg-[#003870] text-white"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-yellow-300" />
            Análise de IA
          </Button>

          {/* Full Screen */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="h-8 w-8 text-slate-600"
            title={isFullScreen ? 'Sair da tela cheia' : 'Tela cheia'}
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Barra de Filtros Compacta e Recolhível */}
      <StockHistoryFilterBar
        filters={filtros}
        onChange={setFiltros}
        onSearch={() => loadData()}
        onReset={() => {
          setFiltros({
            empresa: 'TODAS',
            centro: 'TODOS',
            linha_producao: 'TODOS',
            deposito: 'TODOS',
            grupo_estoque: 'TODOS',
            proprietario: 'TODOS',
            terceiro: 'TODOS',
            tipo_material: 'TODOS',
            classificacao: 'TODAS',
            familia: 'TODAS',
            codigo_sap: '',
            descricao_material: '',
            situacao_estoque: 'TODAS',
            data_inicial: '2026-01-01',
            data_final: '2026-04-10',
            datas_especificas: [],
            ano: '2026',
            mes: 'TODOS',
            unidade_medida: 't',
            periodicidade: 'MENSAL',
            criterio_consolidacao: 'FECHAMENTO',
          })
        }}
        onTriggerSap={handleRefreshSap}
        onSaveQuery={() => setSaveQueryModalOpen(true)}
        loadingSap={refreshingSap}
      />

      {/* Cards de Indicadores (Topo) */}
      <StockHistoryCardsGrid
        kpis={kpis}
        onCardClick={(cardKey, cardTitle) => {
          setDrilldownKey(cardKey)
          setDrilldownTitle(cardTitle)
        }}
      />

      {/* Barra de Controle da Tabela Matriz */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-lg border border-slate-200">
        <div className="flex items-center gap-2">
          <TableIcon className="w-4 h-4 text-[#004c97]" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Matriz Histórica de Fechamento de Saldos
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            ({matriz.linhas.length} linhas hierárquicas • {matriz.datas.length} posições temporais)
          </span>
        </div>

        {/* Alternância de Visão Sintética / Analítica */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setVisao('SINTETICA')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                visao === 'SINTETICA'
                  ? 'bg-white text-[#004c97] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Visão Sintética (Somatórios)
            </button>
            <button
              type="button"
              onClick={() => setVisao('ANALITICA')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                visao === 'ANALITICA'
                  ? 'bg-white text-[#004c97] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Visão Analítica (8 Situações)
            </button>
          </div>
        </div>
      </div>

      {/* Tabela Matriz com 3 Primeiras Colunas Fixas e 2 Níveis de Cabeçalho */}
      <StockHistoryTable
        linhas={matriz.linhas}
        datas={matriz.datas}
        visao={visao}
        onVisaoChange={setVisao}
        loading={loading}
      />

      {/* Rodapé Informativo */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 p-3 bg-blue-50/50 border border-blue-100 rounded-lg text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#004c97] shrink-0" />
          <span>
            Critério Temporal Ativo: <strong>{filtros.criterio_consolidacao}</strong> para a
            periodicidade <strong>{filtros.periodicidade}</strong>. Os estoques de datas distintas
            representam posições estáticas de fechamento e nunca movimentações somadas.
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-mono">
          HUB Ciafal • ISO 9001 • Rastreabilidade Garantida
        </div>
      </div>

      {/* Modais */}
      {drilldownKey && (
        <StockCardDrilldownModal
          open={Boolean(drilldownKey)}
          onOpenChange={(open) => !open && setDrilldownKey(null)}
          cardKey={drilldownKey}
          cardTitle={drilldownTitle || cardTitles[drilldownKey] || 'Indicador'}
          snapshots={snapshots}
          dataReferencia={kpis.data_mais_recente}
        />
      )}

      <StockTwoDatesComparisonModal
        open={compareModalOpen}
        onOpenChange={setCompareModalOpen}
        matriz={matriz}
        datasDisponiveis={matriz.datas}
      />

      <StockExportModal
        open={exportModalOpen}
        onOpenChange={setExportModalOpen}
        matriz={matriz}
        kpis={kpis}
        filtros={filtros}
        onOpenAiAnalysis={() => navigate('/pcp/historico-estoque/ia')}
      />

      <StockSaveQueryModal
        open={saveQueryModalOpen}
        onOpenChange={setSaveQueryModalOpen}
        filtros={filtros}
        visao={visao}
      />
    </div>
  )
}
