/**
 * Resumo de Custos do Lote de Retrabalho — COM FILTROS.
 * Lê ao vivo da collection `pcp_rework_items` filtrando pelo lote selecionado.
 * Filtros: por material (combobox) e por período (data inicial / final, dd/mm/aaaa).
 * Os filtros afetam total, quantidade e breakdown por material — recalculados ao vivo.
 * Sem mock, sem dados fictícios: estado vazio real quando não há registros.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { pb } from '../../lib/pocketbase/client'
import { AlertTriangle, Coins, Filter, Layers, Package, RefreshCw, X } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export interface PcpReworkItemRecord {
  id: string
  material_code: string
  material_description: string
  lot_number: string
  rework_quantity: number
  unit: string
  rework_center_code: string
  rework_reason: string
  rework_notes: string
  rework_operation: string
  rework_cost?: number | string
  status: string
  created: string
}

interface ReworkLotCostSummaryProps {
  /** Lote atualmente selecionado no fluxo de retrabalho (null = nenhum lote). */
  lotNumber: string | null
  /** Chave externa de recarga (incrementada pelo pai ao clicar em Atualizar). */
  refreshKey?: number
}

interface MaterialBreakdown {
  key: string
  materialCode: string
  materialDescription: string
  quantity: number
  units: Set<string>
  cost: number
  hasCostData: boolean
  itemCount: number
  createdAt: string
}

const formatBRL = (value: number): string =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const formatQty = (value: number): string =>
  value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })

const formatDateTime = (value: string): string => {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '--'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Converte uma data do input (yyyy-mm-dd) para timestamps de início/fim do dia. */
const dayRange = (dateStr: string): { start: number; end: number } => {
  const [y, m, d] = dateStr.split('-').map(Number)
  const start = new Date(y, m - 1, d, 0, 0, 0, 0).getTime()
  const end = new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
  return { start, end }
}

const toNumber = (value: unknown): number | null => {
  if (value === undefined || value === null || value === '') return null
  const n = typeof value === 'string' ? Number(value.replace(',', '.')) : Number(value)
  return Number.isNaN(n) ? null : n
}

export const ReworkLotCostSummary: React.FC<ReworkLotCostSummaryProps> = ({
  lotNumber,
  refreshKey = 0,
}) => {
  const [records, setRecords] = useState<PcpReworkItemRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)

  // Filtros (afetam apenas a exibição, não a consulta bruta — que fica presa ao lote)
  const [materialFilter, setMaterialFilter] = useState<string>('ALL')
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')

  const loadItems = useCallback(async () => {
    if (!lotNumber) {
      setRecords([])
      setError(null)
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      const escaped = lotNumber.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
      const result = await pb.collection('pcp_rework_items').getList(1, 200, {
        filter: `lot_number="${escaped}"`,
        sort: '-created',
      })
      setRecords(
        (result.items || []).map((r: any) => ({
          id: r.id,
          material_code: r.material_code || '',
          material_description: r.material_description || '',
          lot_number: r.lot_number || '',
          rework_quantity: Number(r.rework_quantity) || 0,
          unit: r.unit || '',
          rework_center_code: r.rework_center_code || '',
          rework_reason: r.rework_reason || '',
          rework_notes: r.rework_notes || '',
          rework_operation: r.rework_operation || '',
          rework_cost: r.rework_cost,
          status: r.status || 'PENDENTE',
          created: r.created,
        })),
      )
      setLastUpdatedAt(formatDateTime(new Date().toISOString()))
    } catch (consultErr) {
      console.error('[ReworkLotCostSummary] Erro ao consultar pcp_rework_items:', consultErr)
      setError('Não foi possível carregar o resumo de custos do lote.')
      setRecords([])
    } finally {
      setIsLoading(false)
    }
  }, [lotNumber])

  useEffect(() => {
    loadItems()
  }, [loadItems, refreshKey])

  // Troca de lote: mantém os filtros (critério 3) — nenhum reset aqui.

  const availableMaterials = useMemo(() => {
    const map = new Map<string, string>()
    for (const it of records) {
      const code = it.material_code || '(sem material)'
      if (!map.has(code)) map.set(code, it.material_description || '')
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [records])

  const filteredRecords = useMemo(() => {
    const fromTs = dateFrom ? dayRange(dateFrom).start : null
    const toTs = dateTo ? dayRange(dateTo).end : null
    return records.filter((it) => {
      if (materialFilter !== 'ALL' && (it.material_code || '(sem material)') !== materialFilter) {
        return false
      }
      if (fromTs !== null || toTs !== null) {
        const t = new Date(it.created).getTime()
        if (Number.isNaN(t)) return false
        if (fromTs !== null && t < fromTs) return false
        if (toTs !== null && t > toTs) return false
      }
      return true
    })
  }, [records, materialFilter, dateFrom, dateTo])

  const totals = useMemo(() => {
    let totalCost = 0
    let totalQty = 0
    const byMaterial = new Map<string, MaterialBreakdown>()

    for (const it of filteredRecords) {
      const cost = toNumber(it.rework_cost)
      const qty = Number(it.rework_quantity) || 0
      totalCost += cost ?? 0
      totalQty += qty

      const key = it.material_code || '(sem material)'
      const entry = byMaterial.get(key) || {
        key,
        materialCode: it.material_code,
        materialDescription: it.material_description,
        quantity: 0,
        units: new Set<string>(),
        cost: 0,
        hasCostData: false,
        itemCount: 0,
        createdAt: '',
      }
      entry.quantity += qty
      if (it.unit) entry.units.add(it.unit)
      if (cost !== null) {
        entry.cost += cost
        entry.hasCostData = true
      }
      entry.itemCount += 1
      if (it.created && (!entry.createdAt || it.created > entry.createdAt)) {
        entry.createdAt = it.created
      }
      byMaterial.set(key, entry)
    }

    return {
      totalCost,
      totalQty,
      itemCount: filteredRecords.length,
      breakdown: Array.from(byMaterial.values()).sort((a, b) => b.cost - a.cost),
      hasAnyCostData: Array.from(byMaterial.values()).some((b) => b.hasCostData),
    }
  }, [filteredRecords])

  const hasActiveFilters = materialFilter !== 'ALL' || dateFrom !== '' || dateTo !== ''
  const clearFilters = () => {
    setMaterialFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  // Nenhum lote selecionado
  if (!lotNumber) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 mb-2">
          <Coins className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-700">Resumo de Custos do Lote</h3>
        </div>
        <p className="text-xs text-slate-500">
          Selecione um lote de retrabalho para visualizar o resumo de custos acumulados.
        </p>
      </div>
    )
  }

  return (
    <div
      className="rounded-lg border border-slate-200 bg-white overflow-hidden"
      data-testid="rework-lot-cost-summary"
      data-lot={lotNumber}
    >
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-bold text-slate-800">Resumo de Custos do Lote</h3>
          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
            Lote {lotNumber}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdatedAt && (
            <span className="text-[10px] text-slate-500 hidden sm:inline">
              Atualizado em {lastUpdatedAt}
            </span>
          )}
          <button
            type="button"
            onClick={loadItems}
            disabled={isLoading}
            aria-label="Atualizar resumo de custos do lote"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Filtros: material e período */}
      <div
        className="flex flex-wrap items-end gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/60"
        data-testid="rework-cost-filters"
      >
        <div className="flex items-center gap-1.5 text-slate-600 self-center">
          <Filter className="w-3.5 h-3.5" />
          <span className="text-[10px] font-black uppercase tracking-wide">Filtros</span>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="rework-cost-material-filter"
            className="text-[10px] font-bold uppercase text-slate-500"
          >
            Material
          </label>
          <Select value={materialFilter} onValueChange={setMaterialFilter}>
            <SelectTrigger
              id="rework-cost-material-filter"
              className="h-8 w-[220px] text-xs bg-white"
            >
              <SelectValue placeholder="Todos os materiais" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os materiais</SelectItem>
              {availableMaterials.map(([code, desc]) => (
                <SelectItem key={code} value={code}>
                  {desc ? `${code} — ${desc}` : code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="rework-cost-date-from"
            className="text-[10px] font-bold uppercase text-slate-500"
          >
            Período — de
          </label>
          <input
            id="rework-cost-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="rework-cost-date-to"
            className="text-[10px] font-bold uppercase text-slate-500"
          >
            até
          </label>
          <input
            id="rework-cost-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            aria-label="Limpar filtros do resumo de custos"
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-semibold border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            <X className="w-3.5 h-3.5" />
            Limpar filtros
          </button>
        )}

        {hasActiveFilters && (
          <span className="text-[10px] text-slate-500 self-center ml-auto">
            {filteredRecords.length} de {records.length} registro(s) no filtro
          </span>
        )}
      </div>

      {/* Corpo */}
      <div className="p-4">
        {error ? (
          <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3">
            <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5" />
            <div className="text-xs text-red-800">
              <p className="font-semibold">Erro ao consultar a collection pcp_rework_items</p>
              <p className="mt-0.5">{error}</p>
              <button
                type="button"
                onClick={loadItems}
                className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded border border-red-300 bg-white text-[11px] font-semibold text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
              >
                <RefreshCw className="w-3 h-3" />
                Tentar novamente
              </button>
            </div>
          </div>
        ) : isLoading && records.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 rounded-md bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Package className="w-8 h-8 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-600">
              Nenhum item de retrabalho registrado para o lote {lotNumber}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Adicione itens de retrabalho para este lote para visualizar os custos acumulados.
            </p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Filter className="w-8 h-8 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-600">
              Nenhum registro corresponde aos filtros aplicados
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ajuste o material ou o período para visualizar os custos.
            </p>
          </div>
        ) : (
          <>
            {/* Cards de totais */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="rounded-md border border-slate-200 bg-gradient-to-br from-amber-50 to-white p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                    Custo Total do Lote
                  </span>
                </div>
                <p className="text-xl font-black text-slate-900 tabular-nums">
                  {totals.hasAnyCostData ? formatBRL(totals.totalCost) : '—'}
                </p>
                {!totals.hasAnyCostData && (
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Sem custo informado nos itens registrados
                  </p>
                )}
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Package className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                    Quantidade Total
                  </span>
                </div>
                <p className="text-xl font-black text-slate-900 tabular-nums">
                  {formatQty(totals.totalQty)}
                  <span className="text-xs font-semibold text-slate-500 ml-1">
                    {[...new Set(filteredRecords.map((r) => r.unit).filter(Boolean))].join(', ') ||
                      'un'}
                  </span>
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                    Itens de Retrabalho
                  </span>
                </div>
                <p className="text-xl font-black text-slate-900 tabular-nums">{totals.itemCount}</p>
              </div>
            </div>

            {/* Breakdown por material */}
            <div className="rounded-md border border-slate-200 overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200">
                <span className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                  Breakdown por Material
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-white border-b border-slate-200">
                      <th className="px-3 py-2 text-left font-bold text-slate-600">Material</th>
                      <th className="px-3 py-2 text-center font-bold text-slate-600">Itens</th>
                      <th className="px-3 py-2 text-right font-bold text-slate-600">Quantidade</th>
                      <th className="px-3 py-2 text-right font-bold text-slate-600">Custo</th>
                      <th className="px-3 py-2 text-right font-bold text-slate-600">
                        Último registro
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.breakdown.map((b) => (
                      <tr key={b.key} className="border-b border-slate-100 last:border-b-0">
                        <td className="px-3 py-2">
                          <p className="font-bold text-slate-800">{b.materialCode}</p>
                          <p className="text-[10px] text-slate-500">{b.materialDescription}</p>
                        </td>
                        <td className="px-3 py-2 text-center text-slate-700">{b.itemCount}</td>
                        <td className="px-3 py-2 text-right text-slate-700 tabular-nums">
                          {formatQty(b.quantity)}{' '}
                          <span className="text-slate-400">{[...b.units].join(', ') || 'un'}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums">
                          {b.hasCostData ? formatBRL(b.cost) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-500 tabular-nums">
                          {b.createdAt ? formatDateTime(b.createdAt) : '--'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default ReworkLotCostSummary
