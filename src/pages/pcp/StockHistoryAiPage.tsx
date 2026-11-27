import React, { useEffect, useState, useMemo } from 'react'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import {
  StockHistoryFilterState,
  StockHistoryAiAnalysisResponse,
} from '../../types/pcp-stock-history'
import {
  fetchStockSnapshots,
  buildMatrizANO2026,
  calculateKPIs,
  runStockHistoryAiAnalysis,
} from '../../services/pcp-stock-history-service'
import { StockHistoryFilterBar } from '../../components/pcp-stock-history/StockHistoryFilterBar'
import {
  Sparkles,
  RefreshCw,
  FileText,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  ShieldAlert,
  Loader2,
  Share2,
} from 'lucide-react'
import { toast } from '../../hooks/use-toast'
import { pb } from '../../lib/pocketbase/client'

export const StockHistoryAiPage: React.FC = () => {
  const [filtros, setFiltros] = useState<StockHistoryFilterState>({
    empresa: 'TODAS',
    centro: 'TODOS',
    linha: 'TODAS',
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

  const [loadingData, setLoadingData] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [snapshots, setSnapshots] = useState<any[]>([])
  const [analise, setAnalise] = useState<StockHistoryAiAnalysisResponse | null>(null)

  const loadData = async () => {
    setLoadingData(true)
    try {
      const data = await fetchStockSnapshots(filtros)
      setSnapshots(data)
    } catch (err: any) {
      console.error('Erro ao carregar dados para análise IA:', err)
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [filtros])

  const matriz = useMemo(() => {
    return buildMatrizANO2026(snapshots, [], filtros)
  }, [snapshots, filtros])

  const kpis = useMemo(() => {
    return calculateKPIs(snapshots, matriz.datas, filtros)
  }, [snapshots, matriz.datas, filtros])

  const handleRunAnalysis = async () => {
    setAnalyzing(true)
    try {
      const res = await runStockHistoryAiAnalysis(filtros, kpis, matriz)
      setAnalise(res)
      toast({
        title: 'Análise de IA concluída',
        description: 'Os 6 tópicos analíticos foram estruturados com base nos dados do período.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro na análise IA',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  // Disparo automático na primeira carga
  useEffect(() => {
    if (!loadingData && snapshots.length > 0 && !analise && !analyzing) {
      handleRunAnalysis()
    }
  }, [loadingData, snapshots.length])

  return (
    <div className="p-4 md:p-6 space-y-5 bg-slate-50 min-h-dvh">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-purple-700 text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              IA — Análise Histórica de Estoque
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-700">
                PCP Corporativo
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Diagnóstico executivo determinístico em 6 seções sem alteração de saldo nem
              alucinações
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={handleRunAnalysis}
            disabled={analyzing}
            className="h-8 text-xs font-semibold bg-purple-700 hover:bg-purple-800 text-white shadow-sm"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Processando Análise...
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Atualizar Análise IA
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <StockHistoryFilterBar
        filtros={filtros}
        onChange={setFiltros}
        onReset={() => {
          setFiltros({
            empresa: 'TODAS',
            centro: 'TODOS',
            linha: 'TODAS',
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
      />

      {/* Conteúdo da Análise em 6 Seções Estruturadas */}
      {analyzing ? (
        <Card className="p-12 text-center bg-white border-slate-200">
          <Loader2 className="w-8 h-8 text-purple-600 animate-spin mx-auto mb-3" />
          <h2 className="text-sm font-bold text-slate-800">
            Avaliando trajetórias de estoque, linhas e desvios de parametrização...
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            O motor de IA corporativa do HUB está cruzando as posições de fechamento de{' '}
            {filtros.data_inicial} até {filtros.data_final}.
          </p>
        </Card>
      ) : analise ? (
        <div className="space-y-4">
          {/* Seção 1: Resumo Executivo */}
          <Card className="p-5 bg-white border-slate-200 shadow-sm border-l-4 border-l-purple-600">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-3">
              <FileText className="w-4 h-4 text-purple-700" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                1. Resumo Executivo
              </h2>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-sans">
              {analise.resumo_executivo}
            </p>
          </Card>

          {/* Grid 2 Seções: Principais Variações e Pontos Críticos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Seção 2: Principais Variações */}
            <Card className="p-5 bg-white border-slate-200 shadow-sm border-l-4 border-l-blue-600">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-3">
                <TrendingUp className="w-4 h-4 text-blue-700" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  2. Principais Variações no Período
                </h2>
              </div>
              <ul className="space-y-2">
                {analise.principais_variacoes.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Seção 3: Pontos Críticos */}
            <Card className="p-5 bg-white border-slate-200 shadow-sm border-l-4 border-l-amber-500">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  3. Pontos Críticos Operacionais
                </h2>
              </div>
              <ul className="space-y-2">
                {analise.pontos_criticos.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Grid 2 Seções: Riscos e Oportunidades */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Seção 4: Riscos Identificados */}
            <Card className="p-5 bg-white border-slate-200 shadow-sm border-l-4 border-l-red-500">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-3">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  4. Riscos Identificados
                </h2>
              </div>
              <ul className="space-y-2">
                {analise.riscos_identificados.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Seção 5: Oportunidades de Melhoria */}
            <Card className="p-5 bg-white border-slate-200 shadow-sm border-l-4 border-l-emerald-600">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-3">
                <Lightbulb className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  5. Oportunidades de Melhoria
                </h2>
              </div>
              <ul className="space-y-2">
                {analise.oportunidades_melhoria.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Seção 6: Recomendações para o PCP */}
          <Card className="p-5 bg-white border-slate-200 shadow-sm border-l-4 border-l-[#004c97]">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-3">
              <CheckCircle2 className="w-4 h-4 text-[#004c97]" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                6. Recomendações Estruturadas para o PCP
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analise.recomendacoes_pcp.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 flex items-start gap-2"
                >
                  <div className="px-1.5 py-0.5 rounded bg-blue-100 text-[#004c97] font-bold text-[10px] shrink-0">
                    REC-{idx + 1}
                  </div>
                  <span className="leading-relaxed">{item}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-12 text-center bg-white border-slate-200">
          <p className="text-sm font-semibold text-slate-700">Nenhuma análise disponível</p>
          <Button variant="outline" size="sm" onClick={handleRunAnalysis} className="mt-3 text-xs">
            Gerar Diagnóstico com IA
          </Button>
        </Card>
      )}
    </div>
  )
}
