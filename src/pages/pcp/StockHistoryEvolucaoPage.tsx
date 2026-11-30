import React, { useEffect, useState, useMemo } from 'react'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { StockHistoryFilterState } from '../../types/pcp-stock-history'
import {
  fetchStockHistorySnapshots,
  buildMatrizHierarquia,
  getStockHistoryParameters,
} from '../../services/pcp-stock-history-service'
import { StockHistoryFilterBar } from '../../components/pcp-stock-history/StockHistoryFilterBar'
import { formatTons3Decimals } from '../../lib/formatters-ptbr'
import { TrendingUp, BarChart3, LineChart as LineChartIcon, Download, Layers } from 'lucide-react'
import { toast } from '../../hooks/use-toast'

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

export const StockHistoryEvolucaoPage: React.FC = () => {
  const [filtros, setFiltros] = useState<StockHistoryFilterState>({ ...DEFAULT_FILTERS })

  const [loading, setLoading] = useState(true)
  const [snapshots, setSnapshots] = useState<any[]>([])
  const [params, setParams] = useState<any[]>([])
  const [dirty, setDirty] = useState(true)
  const [chartType, setChartType] = useState<'LINE' | 'BAR'>('LINE')

  const loadData = async () => {
    setLoading(true)
    setDirty(false)
    try {
      const [data, paramRes] = await Promise.all([
        fetchStockHistorySnapshots(filtros),
        getStockHistoryParameters(),
      ])
      setSnapshots(data)
      setParams(paramRes)
    } catch (err: any) {
      console.error('Erro ao carregar snapshots de evolução:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (dirty) loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, filtros])

  const matriz = useMemo(() => {
    return buildMatrizHierarquia(snapshots, params, [])
  }, [snapshots, params])

  // Séries temporais consolidadas
  const chartData = useMemo(() => {
    const datas = matriz.datas
    return datas.map((dataKey) => {
      const dataFormatada = dataKey.split('-').reverse().slice(0, 2).join('/')
      let total = 0
      let ciafal = 0
      let terceiros = 0
      let arcelor = 0
      let vallourec = 0
      let livre = 0
      let bloqueado = 0
      let cq = 0
      let transito = 0

      // Matéria-prima por Linha
      let mpL1 = 0
      let mpL2 = 0
      let mpSDC = 0
      let mpLPP = 0

      matriz.linhas.forEach((linha) => {
        if (linha.is_total_geral) {
          total = linha.valores_por_data[dataKey]?.somatorio || 0
          livre = linha.valores_por_data[dataKey]?.utilizacao_livre || 0
          bloqueado = linha.valores_por_data[dataKey]?.bloqueado || 0
          cq = linha.valores_por_data[dataKey]?.controle_qualidade || 0
          transito = linha.valores_por_data[dataKey]?.transito_te || 0
        } else if (linha.is_subtotal) {
          const val = linha.valores_por_data[dataKey]?.somatorio || 0
          if (linha.grupo_estoque.includes('CIAFAL') && !linha.grupo_estoque.includes('TERCEIROS'))
            ciafal = val
          if (linha.grupo_estoque.includes('TERCEIROS')) terceiros = val
          if (linha.grupo_estoque.includes('ARCELOR')) arcelor = val
          if (linha.grupo_estoque.includes('VALLOUREC')) vallourec = val
        } else {
          // Detalhe Linhas MP Ciafal
          const v = linha.valores_por_data[dataKey]?.somatorio || 0
          if (linha.classificacao.includes('Matéria-prima L1')) mpL1 += v
          if (linha.classificacao.includes('Matéria-prima L2')) mpL2 += v
          if (linha.classificacao.includes('Matéria-prima SDC')) mpSDC += v
          if (linha.classificacao.includes('Matéria-prima LPP')) mpLPP += v
        }
      })

      return {
        dataKey,
        dataFormatada,
        total,
        ciafal,
        terceiros,
        arcelor,
        vallourec,
        livre,
        bloqueado,
        cq,
        transito,
        mpL1,
        mpL2,
        mpSDC,
        mpLPP,
      }
    })
  }, [matriz])

  const handleExportChartCsv = () => {
    try {
      const headers = [
        'Data',
        'Total Geral (t)',
        'Ciafal (t)',
        'Terceiros (t)',
        'Arcelor (t)',
        'Vallourec (t)',
      ]
      const rows = chartData.map((c) =>
        [
          c.dataKey,
          c.total.toFixed(3).replace('.', ','),
          c.ciafal.toFixed(3).replace('.', ','),
          c.terceiros.toFixed(3).replace('.', ','),
          c.arcelor.toFixed(3).replace('.', ','),
          c.vallourec.toFixed(3).replace('.', ','),
        ].join(';'),
      )
      const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `evolucao_estoque_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast({ title: 'Dados da evolução exportados' })
    } catch (err: any) {
      toast({ title: 'Erro ao exportar', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-5 bg-slate-50 min-h-dvh">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#004c97] text-white">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Evolução Temporal de Estoque
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              PCP Robotizado • Trajetória de saldos por empresa, linhas industriais e situações de
              qualidade
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setChartType('LINE')}
              className={`p-1.5 rounded text-xs font-semibold flex items-center gap-1 ${
                chartType === 'LINE' ? 'bg-white text-[#004c97] shadow-sm' : 'text-slate-600'
              }`}
            >
              <LineChartIcon className="w-4 h-4" /> Linhas
            </button>
            <button
              type="button"
              onClick={() => setChartType('BAR')}
              className={`p-1.5 rounded text-xs font-semibold flex items-center gap-1 ${
                chartType === 'BAR' ? 'bg-white text-[#004c97] shadow-sm' : 'text-slate-600'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> Barras
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportChartCsv}
            className="h-8 text-xs font-semibold text-slate-700 border-slate-300"
          >
            <Download className="w-3.5 h-3.5 mr-1 text-[#004c97]" />
            Exportar Séries
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <StockHistoryFilterBar
        filters={filtros}
        onChange={(f) => {
          setFiltros(f)
          setDirty(true)
        }}
        onSearch={loadData}
        onTriggerSap={() => {
          toast({
            title: 'Atualização SAP',
            description: 'Disponível na tela de Consulta Histórica.',
          })
        }}
        onSaveQuery={() => {
          toast({
            title: 'Salvar Consulta',
            description: 'Salvamento de consultas está disponível na tela de Consulta Histórica.',
          })
        }}
        onReset={() => {
          setFiltros({ ...DEFAULT_FILTERS })
          setDirty(true)
        }}
      />

      {/* Gráfico 1: Evolução Consolidada por Empresa */}
      <Card className="p-4 bg-white border-slate-200 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#004c97]" />
            <h2 className="text-sm font-bold text-slate-800">
              Evolução do Estoque Total e por Empresa (t)
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {chartData.length} pontos temporais
          </span>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'LINE' ? (
              <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="dataFormatada" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${(v / 1000).toFixed(1)}k t`}
                />
                <Tooltip formatter={(v: any) => [formatTons3Decimals(Number(v)), '']} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Geral"
                  stroke="#004c97"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="ciafal"
                  name="Ciafal"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="terceiros"
                  name="Ciafal / Terceiros"
                  stroke="#f59e0b"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="arcelor"
                  name="Arcelor"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="vallourec"
                  name="Vallourec"
                  stroke="#10b981"
                  strokeWidth={2}
                />
              </LineChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="dataFormatada" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${(v / 1000).toFixed(1)}k t`}
                />
                <Tooltip formatter={(v: any) => [formatTons3Decimals(Number(v)), '']} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="ciafal" name="Ciafal" fill="#0ea5e9" stackId="a" />
                <Bar dataKey="terceiros" name="Ciafal / Terceiros" fill="#f59e0b" stackId="a" />
                <Bar dataKey="arcelor" name="Arcelor" fill="#8b5cf6" stackId="a" />
                <Bar dataKey="vallourec" name="Vallourec" fill="#10b981" stackId="a" />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Gráficos em Grid Duplo: MP por Linha + Qualidade/Situações */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Comparação Matéria-Prima L1 x L2 x SDC x LPP */}
        <Card className="p-4 bg-white border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
            <TrendingUp className="w-4 h-4 text-[#004c97]" />
            <h2 className="text-sm font-bold text-slate-800">
              Matéria-Prima: L1 × L2 × SDC × LPP (t)
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="dataFormatada" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: any) => [formatTons3Decimals(Number(v)), '']} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="mpL1"
                  name="MP L1"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="mpL2"
                  name="MP L2"
                  stroke="#dc2626"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="mpSDC"
                  name="MP SDC"
                  stroke="#16a34a"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="mpLPP"
                  name="MP LPP"
                  stroke="#9333ea"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Situações de Estoque: Livre, Bloqueado, CQ e Trânsito */}
        <Card className="p-4 bg-white border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
            <BarChart3 className="w-4 h-4 text-[#004c97]" />
            <h2 className="text-sm font-bold text-slate-800">
              Composição de Situação de Estoque (t)
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="dataFormatada" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: any) => [formatTons3Decimals(Number(v)), '']} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="livre" name="Livre" fill="#10b981" />
                <Bar dataKey="cq" name="Controle Qualidade" fill="#f59e0b" />
                <Bar dataKey="bloqueado" name="Bloqueado" fill="#ef4444" />
                <Bar dataKey="transito" name="Trânsito/TE" fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}
