import React, { useEffect, useMemo, useState } from 'react'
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
  generateStockHistoryAiAnalysis,
  triggerSapStockCapture,
  getStockHistoryParameters,
} from '../../services/pcp-stock-history-service'
import { StockHistoryFilterBar } from '../../components/pcp-stock-history/StockHistoryFilterBar'
import { StockHistoryCardsGrid } from '../../components/pcp-stock-history/StockHistoryCardsGrid'
import { toast } from '../../hooks/use-toast'
import { useNavigate } from 'react-router-dom'
import { Sparkles, RefreshCw, Loader2, ClipboardCopy, ArrowLeft, AlertTriangle } from 'lucide-react'

// Tipo derivado do retorno real da função de análise de IA da service
type AiAnalysisResponse = Awaited<ReturnType<typeof generateStockHistoryAiAnalysis>>

const DEFAULT_FILTERS: StockHistoryFilterState = {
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
}

export const StockHistoryAiPage: React.FC = () => {
  const navigate = useNavigate()

  const [filtros, setFiltros] = useState<StockHistoryFilterState>({ ...DEFAULT_FILTERS })
  const [snapshots, setSnapshots] = useState<StockHistorySnapshotRecord[]>([])
  const [params, setParams] = useState<StockHistoryParamRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshingSap, setRefreshingSap] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [aiResult, setAiResult] = useState<AiAnalysisResponse | null>(null)

  useEffect(() => {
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
        toast({
          title: 'Erro ao carregar dados',
          description: err?.message || 'Falha inesperada.',
          variant: 'destructive',
        })
      } finally {
        setLoading(false)
      }
    }
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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

  const periodoTexto = useMemo(() => {
    if (filtros.datas_especificas && filtros.datas_especificas.length > 0) {
      return `Datas: ${filtros.datas_especificas.join(', ')}`
    }
    return `Período: ${filtros.data_inicial} a ${filtros.data_final}`
  }, [filtros.datas_especificas, filtros.data_inicial, filtros.data_final])

  const handleRunAnalysis = async () => {
    setAnalyzing(true)
    try {
      const res = await generateStockHistoryAiAnalysis({
        dados_tabela: matriz.linhas,
        kpis,
        filtros,
        datas_referencia: matriz.datas,
        periodo_texto: periodoTexto,
      })
      setAiResult(res)
      toast({ title: 'Análise de IA concluída' })
    } catch (err: any) {
      toast({
        title: 'Falha na análise de IA',
        description: err?.message || 'Erro inesperado.',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  // Handler de captura SAP manual — respeita a chave de permissão pcp.stock_history.*
  const handleTriggerSap = async () => {
    setRefreshingSap(true)
    try {
      const res = await triggerSapStockCapture({
        centro: filtros.centro !== 'TODOS' ? filtros.centro : undefined,
      })
      toast({
        title: 'Status da Integração SAP',
        description: res.mensagem || res.error || 'Solicitação registrada.',
      })
    } catch (err: any) {
      const isPermissionDenied =
        err?.status === 403 || err?.response?.code === 403 || /permiss/i.test(String(err?.message))
      toast({
        title: isPermissionDenied ? 'Permissão negada' : 'Falha na captura SAP',
        description: isPermissionDenied
          ? 'Você não possui permissão para atualizar os dados SAP do Histórico Estoque (pcp.stock_history.view).'
          : err?.message || 'Erro inesperado.',
        variant: 'destructive',
      })
    } finally {
      setRefreshingSap(false)
    }
  }

  const buildTableText = (): string => {
    const header = ['Linha', ...matriz.datas].join(' | ')
    const rows = matriz.linhas.map((l) => {
      const vals = matriz.datas.map((d) => {
        const c = l.valores_por_data?.[d]
        return c ? c.somatorio.toFixed(3).replace('.', ',') : '-'
      })
      const rotulo = l.is_subtotal || l.is_total_geral ? l.classificacao : l.classificacao
      return [rotulo, ...vals].join(' | ')
    })
    return [header, ...rows].join('\n')
  }

  const handleCopyTable = async () => {
    try {
      await navigator.clipboard.writeText(buildTableText())
      toast({ title: 'Dados da matriz copiados' })
    } catch {
      toast({ title: 'Não foi possível copiar os dados', variant: 'destructive' })
    }
  }

  const handleSearch = () => {
    toast({ title: 'Filtros aplicados', description: periodoTexto })
  }

  return (
    <div className="p-4 md:p-6 space-y-5 bg-slate-50 min-h-dvh">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-[#004c97] text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Análise de IA — Histórico Estoque
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-[#004c97] tracking-normal">
                  ANO 2026
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                PCP Robotizado • Análise inteligente da matriz histórica de estoque (Ciafal,
                Terceiros, Arcelor e Vallourec)
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/pcp/historico-estoque')}
            className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Voltar à Consulta
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleRunAnalysis}
            disabled={analyzing || loading}
            className="h-8 text-xs font-semibold bg-[#004c97] hover:bg-[#003870] text-white"
          >
            {analyzing ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 mr-1.5 text-yellow-300" />
            )}
            {analyzing ? 'Analisando...' : 'Executar Análise de IA'}
          </Button>
        </div>
      </div>

      {/* Filtros (mesma barra da Consulta) */}
      <StockHistoryFilterBar
        filters={filtros}
        onChange={setFiltros}
        onSearch={handleSearch}
        onReset={() => setFiltros({ ...DEFAULT_FILTERS })}
        onTriggerSap={handleTriggerSap}
        onSaveQuery={() =>
          toast({
            title: 'Salvar Consulta',
            description: 'Salvamento de consultas está disponível na tela de Consulta Histórica.',
          })
        }
        loadingSap={refreshingSap}
      />

      {/* Painel de contexto da análise */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
            Estoque Total
          </p>
          <p className="text-lg font-bold text-slate-900 mt-1">
            {kpis.estoque_total.toLocaleString('pt-BR', { minimumFractionDigits: 3 })} t
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
            Estoque Ciafal
          </p>
          <p className="text-lg font-bold text-slate-900 mt-1">
            {kpis.estoque_ciafal.toLocaleString('pt-BR', { minimumFractionDigits: 3 })} t
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
            Estoque em Terceiros
          </p>
          <p className="text-lg font-bold text-slate-900 mt-1">
            {kpis.estoque_terceiros.toLocaleString('pt-BR', { minimumFractionDigits: 3 })} t
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
            Período / Datas
          </p>
          <p className="text-sm font-semibold text-slate-800 mt-1">{periodoTexto}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {matriz.linhas.length} linhas • {matriz.datas.length} posições temporais
          </p>
        </div>
      </div>

      {/* Ações da análise */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopyTable}
          className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
        >
          <ClipboardCopy className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
          Copiar dados da matriz
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleTriggerSap}
          disabled={refreshingSap}
          className="h-8 text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 mr-1.5 text-blue-600 ${refreshingSap ? 'animate-spin' : ''}`}
          />
          {refreshingSap ? 'Consultando SAP...' : 'Atualizar dados SAP'}
        </Button>
      </div>

      {/* Resultado da Análise */}
      {analyzing && (
        <div className="flex flex-col items-center justify-center gap-2 p-10 bg-white rounded-lg border border-slate-200">
          <Loader2 className="w-6 h-6 text-[#004c97] animate-spin" />
          <p className="text-sm text-slate-600">
            A IA está analisando a matriz histórica ({matriz.linhas.length} linhas,{' '}
            {matriz.datas.length} datas)...
          </p>
        </div>
      )}

      {!analyzing && aiResult && (
        <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#004c97]" />
              <span className="text-sm font-bold text-slate-800">Resultado da Análise de IA</span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              {aiResult.gerado_por
                ? `Gerado por ${aiResult.gerado_por}`
                : 'Fonte: endpoint /pcp/stock-history/ai-analysis'}
              {aiResult.gerado_em
                ? ` • ${new Date(aiResult.gerado_em).toLocaleString('pt-BR')}`
                : ''}
            </span>
          </div>
          <pre className="text-sm text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
            {aiResult.analise_markdown}
          </pre>
        </div>
      )}

      {!analyzing && !aiResult && !loading && (
        <div className="flex flex-col items-center gap-2 p-10 bg-white rounded-lg border border-dashed border-slate-300 text-center">
          <AlertTriangle className="w-6 h-6 text-amber-500" />
          <p className="text-sm text-slate-600">
            Nenhuma análise executada ainda. Ajuste os filtros acima e clique em{' '}
            <strong>Executar Análise de IA</strong>.
          </p>
          <p className="text-[11px] text-slate-500">
            A análise considera somente os dados reais consultados da matriz — a IA não altera
            saldos nem programação.
          </p>
        </div>
      )}
    </div>
  )
}
