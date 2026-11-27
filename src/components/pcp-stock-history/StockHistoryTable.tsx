import React, { useState } from 'react'
import { MatrizLinhaHierarquia } from '../../types/pcp-stock-history'
import { formatTons3DecimalsValue } from '../../lib/formatters-ptbr'
import { Card } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Maximize2, Minimize2, ChevronRight, ChevronDown, Columns, Search } from 'lucide-react'

interface StockHistoryTableProps {
  linhas: MatrizLinhaHierarquia[]
  datas: string[]
  visao: 'SINTETICA' | 'ANALITICA'
  onVisaoChange: (visao: 'SINTETICA' | 'ANALITICA') => void
  loading?: boolean
}

export const StockHistoryTable: React.FC<StockHistoryTableProps> = ({
  linhas,
  datas,
  visao,
  onVisaoChange,
  loading = false,
}) => {
  const [fullscreen, setFullscreen] = useState(false)
  const [termoFiltroTabela, setTermoFiltroTabela] = useState('')
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({})
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})

  const toggleDateExpanded = (date: string) => {
    setExpandedDates((prev) => ({ ...prev, [date]: !prev[date] }))
  }

  const toggleGroupCollapsed = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }))
  }

  const toggleFullscreen = () => {
    setFullscreen(!fullscreen)
  }

  // Filtragem rápida textual na tabela
  const linhasFiltradas = linhas.filter((l) => {
    if (l.is_total_geral) return true
    if (l.is_subtotal) return true
    if (!termoFiltroTabela) return true
    const t = termoFiltroTabela.toLowerCase()
    return (
      l.grupo_estoque.toLowerCase().includes(t) ||
      l.tipo_material.toLowerCase().includes(t) ||
      l.classificacao.toLowerCase().includes(t)
    )
  })

  const dataMaisRecente = datas.length > 0 ? datas[datas.length - 1] : ''

  const formatDataBr = (iso: string) => {
    if (!iso) return ''
    const parts = iso.split('-')
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
    return iso
  }

  return (
    <Card
      className={`border-slate-200 shadow-sm bg-white overflow-hidden transition-all ${
        fullscreen ? 'fixed inset-3 z-50 p-4 flex flex-col bg-white shadow-2xl' : 'mb-6'
      }`}
    >
      {/* Controles da Matriz */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-md p-0.5">
            <Button
              variant={visao === 'SINTETICA' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onVisaoChange('SINTETICA')}
              className={`h-7 text-xs px-3 font-medium ${
                visao === 'SINTETICA' ? 'bg-[#004c97] text-white' : 'text-slate-600'
              }`}
            >
              Visão Sintética
            </Button>
            <Button
              variant={visao === 'ANALITICA' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onVisaoChange('ANALITICA')}
              className={`h-7 text-xs px-3 font-medium ${
                visao === 'ANALITICA' ? 'bg-[#004c97] text-white' : 'text-slate-600'
              }`}
            >
              Visão Analítica (8 Situações)
            </Button>
          </div>

          <span className="text-xs text-slate-500 font-medium hidden md:inline">
            Unidade padrão: <strong className="text-slate-700">t (toneladas)</strong> • 3 casas
            decimais
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-48 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
            <Input
              type="text"
              placeholder="Filtrar nesta tabela..."
              value={termoFiltroTabela}
              onChange={(e) => setTermoFiltroTabela(e.target.value)}
              className="h-7 text-xs pl-8 bg-white border-slate-300"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="h-7 text-xs border-slate-300 text-slate-700"
            aria-label={fullscreen ? 'Sair da tela cheia' : 'Visualizar tabela em tela cheia'}
          >
            {fullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 mr-1" />
                Reduzir
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 mr-1" />
                Tela Cheia
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Container com scroll horizontal e 3 colunas congeladas (sticky) */}
      <div
        className={`overflow-x-auto relative ${fullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[640px]'}`}
      >
        <table className="w-full text-xs border-collapse text-left">
          {/* Cabeçalho de 2 Níveis */}
          <thead className="sticky top-0 z-20 bg-slate-100 text-slate-700 uppercase tracking-wider font-semibold border-b border-slate-300 shadow-sm">
            {/* Nível 1: Identificação fixa + Datas de Referência */}
            <tr>
              {/* Coluna 1 Fixa: Grupo de Estoque */}
              <th
                rowSpan={visao === 'ANALITICA' ? 2 : 1}
                className="sticky left-0 z-30 bg-slate-200 border-r border-slate-300 px-3 py-2.5 min-w-[190px] w-[190px] text-slate-800 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
              >
                Empresa / Grupo Estoque
              </th>
              {/* Coluna 2 Fixa: Tipo de Material */}
              <th
                rowSpan={visao === 'ANALITICA' ? 2 : 1}
                className="sticky left-[190px] z-30 bg-slate-200 border-r border-slate-300 px-3 py-2.5 min-w-[140px] w-[140px] text-slate-800 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
              >
                Tipo Material
              </th>
              {/* Coluna 3 Fixa: Classificação do Material */}
              <th
                rowSpan={visao === 'ANALITICA' ? 2 : 1}
                className="sticky left-[330px] z-30 bg-slate-200 border-r border-slate-400 px-3 py-2.5 min-w-[230px] w-[230px] text-slate-800 shadow-[3px_0_5px_-1px_rgba(0,0,0,0.15)]"
              >
                Classificação do Material
              </th>

              {/* Colunas por Data */}
              {datas.map((date) => {
                const isRecente = date === dataMaisRecente
                const colSpan = visao === 'ANALITICA' ? 8 : 1
                return (
                  <th
                    key={date}
                    colSpan={colSpan}
                    className={`border-r border-slate-300 px-2 py-2 text-center text-xs font-bold ${
                      isRecente
                        ? 'bg-blue-100/90 text-[#004c97] border-blue-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>{formatDataBr(date)}</span>
                      {isRecente && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#004c97] text-white uppercase tracking-wider font-semibold">
                          Mais Recente
                        </span>
                      )}
                    </div>
                  </th>
                )
              })}
            </tr>

            {/* Nível 2: Situações de Estoque (apenas na visão ANALÍTICA) */}
            {visao === 'ANALITICA' && (
              <tr className="bg-slate-50 border-b border-slate-300 text-[10px] text-slate-600 font-semibold">
                {datas.map((date) => {
                  const isRecente = date === dataMaisRecente
                  return (
                    <React.Fragment key={`sub_${date}`}>
                      <th
                        className={`px-2 py-1.5 text-right border-r border-slate-200 font-bold ${isRecente ? 'bg-blue-50/70 text-[#004c97]' : 'bg-slate-100'}`}
                      >
                        Somatório (t)
                      </th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-200">
                        Livre (t)
                      </th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-200">
                        Segmento (t)
                      </th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-200">
                        Trânsito/TE (t)
                      </th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-200">CQ (t)</th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-200">
                        Restrito (t)
                      </th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-200">
                        Bloqueado (t)
                      </th>
                      <th className="px-2 py-1.5 text-right border-r border-slate-300">
                        Devoluções (t)
                      </th>
                    </React.Fragment>
                  )
                })}
              </tr>
            )}
          </thead>

          {/* Corpo da Matriz */}
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {loading ? (
              <tr>
                <td
                  colSpan={3 + datas.length * (visao === 'ANALITICA' ? 8 : 1)}
                  className="p-8 text-center text-slate-500"
                >
                  Carregando dados históricos do estoque...
                </td>
              </tr>
            ) : linhasFiltradas.length === 0 ? (
              <tr>
                <td
                  colSpan={3 + datas.length * (visao === 'ANALITICA' ? 8 : 1)}
                  className="p-8 text-center text-slate-500"
                >
                  Nenhum registro encontrado para os filtros selecionados.
                </td>
              </tr>
            ) : (
              linhasFiltradas.map((linha, idx) => {
                const isSubtotal = Boolean(linha.is_subtotal)
                const isTotalGeral = Boolean(linha.is_total_geral)

                // Estilo da Linha
                let rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                let rowFont = 'font-normal'
                let borderClass = ''

                if (isSubtotal) {
                  rowBg = 'bg-slate-100/90 hover:bg-slate-200/80'
                  rowFont = 'font-bold text-slate-900'
                  borderClass = 'border-t-2 border-b-2 border-slate-300'
                } else if (isTotalGeral) {
                  rowBg = 'bg-[#004c97]/10 hover:bg-[#004c97]/15'
                  rowFont = 'font-extrabold text-[#004c97] text-xs'
                  borderClass = 'border-t-4 border-b-4 border-[#004c97]'
                }

                return (
                  <tr
                    key={linha.id}
                    className={`${rowBg} ${rowFont} ${borderClass} hover:bg-blue-50/30 transition-colors`}
                  >
                    {/* Coluna 1 Fixa */}
                    <td
                      className={`sticky left-0 z-10 px-3 py-2 border-r border-slate-200 min-w-[190px] w-[190px] truncate ${
                        isTotalGeral
                          ? 'bg-blue-100/95 font-bold text-[#004c97]'
                          : isSubtotal
                            ? 'bg-slate-200/95'
                            : 'bg-white'
                      } shadow-[2px_0_4px_-1px_rgba(0,0,0,0.08)]`}
                    >
                      {linha.grupo_estoque}
                      {linha.subgrupo ? ` (${linha.subgrupo})` : ''}
                    </td>

                    {/* Coluna 2 Fixa */}
                    <td
                      className={`sticky left-[190px] z-10 px-3 py-2 border-r border-slate-200 min-w-[140px] w-[140px] truncate ${
                        isTotalGeral
                          ? 'bg-blue-100/95 font-bold text-[#004c97]'
                          : isSubtotal
                            ? 'bg-slate-200/95'
                            : 'bg-white'
                      } shadow-[2px_0_4px_-1px_rgba(0,0,0,0.08)]`}
                    >
                      {linha.tipo_material}
                    </td>

                    {/* Coluna 3 Fixa */}
                    <td
                      className={`sticky left-[330px] z-10 px-3 py-2 border-r border-slate-300 min-w-[230px] w-[230px] truncate ${
                        isTotalGeral
                          ? 'bg-blue-100/95 font-bold text-[#004c97]'
                          : isSubtotal
                            ? 'bg-slate-200/95'
                            : 'bg-white'
                      } shadow-[3px_0_5px_-1px_rgba(0,0,0,0.12)]`}
                    >
                      {linha.classificacao}
                    </td>

                    {/* Colunas por Data */}
                    {datas.map((date) => {
                      const vals = linha.valores_por_data[date]
                      const isRecente = date === dataMaisRecente

                      if (visao === 'SINTETICA') {
                        const somatorio = vals ? vals.somatorio : 0
                        return (
                          <td
                            key={date}
                            className={`px-3 py-2 text-right font-mono border-r border-slate-200 ${
                              isRecente ? 'bg-blue-50/40 font-semibold' : ''
                            } ${isTotalGeral ? 'text-[#004c97] font-bold text-sm' : ''}`}
                          >
                            {formatTons3DecimalsValue(somatorio)}
                          </td>
                        )
                      }

                      // Visão Analítica (8 Colunas por Data)
                      return (
                        <React.Fragment key={date}>
                          <td
                            className={`px-2 py-2 text-right font-mono border-r border-slate-200 font-bold ${
                              isRecente ? 'bg-blue-100/50 text-[#004c97]' : 'bg-slate-50/70'
                            }`}
                          >
                            {formatTons3DecimalsValue(vals?.somatorio || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-200 text-slate-700">
                            {formatTons3DecimalsValue(vals?.utilizacao_livre || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-200 text-slate-700">
                            {formatTons3DecimalsValue(vals?.segmento_estoque || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-200 text-slate-700">
                            {formatTons3DecimalsValue(vals?.transito_te || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-200 text-amber-700">
                            {formatTons3DecimalsValue(vals?.controle_qualidade || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-200 text-slate-700">
                            {formatTons3DecimalsValue(vals?.restrito || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-200 text-rose-700">
                            {formatTons3DecimalsValue(vals?.bloqueado || 0)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono border-r border-slate-300 text-slate-700">
                            {formatTons3DecimalsValue(vals?.devolucoes || 0)}
                          </td>
                        </React.Fragment>
                      )
                    })}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
