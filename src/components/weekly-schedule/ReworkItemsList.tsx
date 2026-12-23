/**
 * Lista de Retrabalhos do Lote (Programação Semanal — fluxo RETRABALHO).
 * Lê ao vivo da collection `pcp_rework_items` filtrando pelo lote selecionado.
 * Sem mock, sem dados fictícios: estado vazio real quando não há registros.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { pb } from '@/lib/pocketbase/client'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { RefreshCcw, RotateCcw, PackageOpen, AlertTriangle } from 'lucide-react'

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

interface ReworkItemsListProps {
  lotNumber: string | null
  refreshKey?: number
}

const STATUS_LABELS: Record<string, string> = {
  PENDENTE: 'Pendente',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
}

const STATUS_CLASSES: Record<string, string> = {
  PENDENTE: 'bg-amber-100 text-amber-900 border-amber-300',
  EM_EXECUCAO: 'bg-blue-100 text-blue-900 border-blue-300',
  CONCLUIDO: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  CANCELADO: 'bg-rose-100 text-rose-900 border-rose-300',
}

function formatDateTime(value?: string): string {
  if (!value) return '--'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '--'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatCost(value?: number | string | null): string {
  const n = typeof value === 'string' ? Number(value) : value
  if (n === undefined || n === null || Number.isNaN(Number(n))) return '--'
  return Number(n).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  })
}

function formatQty(value?: number | string | null): string {
  const n = typeof value === 'string' ? Number(value) : value
  if (n === undefined || n === null || Number.isNaN(Number(n))) return '--'
  return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
}

export const ReworkItemsList: React.FC<ReworkItemsListProps> = ({ lotNumber, refreshKey = 0 }) => {
  const [items, setItems] = useState<PcpReworkItemRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const loadItems = useCallback(async () => {
    if (!lotNumber) {
      setItems([])
      setError(null)
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      const records = await pb.collection('pcp_rework_items').getList(1, 100, {
        filter: `lot_number="${lotNumber}"`,
        sort: '-created',
      })
      setItems(
        (records.items || []).map((r: any) => ({
          id: r.id,
          material_code: r.material_code || '',
          material_description: r.material_description || '',
          lot_number: r.lot_number || '',
          rework_quantity: r.rework_quantity,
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
    } catch (err) {
      console.error('[ReworkItemsList] Erro ao carregar pcp_rework_items:', err)
      setError('Não foi possível carregar os retrabalhos do lote. Tentar novamente.')
      setItems([])
    } finally {
      setIsLoading(false)
    }
  }, [lotNumber])

  useEffect(() => {
    loadItems()
  }, [loadItems, refreshKey, reloadTick])

  const handleRetry = () => setReloadTick((t) => t + 1)

  const rows = useMemo(() => items, [items])

  if (!lotNumber) {
    return null
  }

  return (
    <Card className="border-slate-200 bg-white rounded-lg p-3 mb-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-amber-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
            Retrabalhos do Lote {lotNumber}
          </h3>
          {!isLoading && !error && (
            <Badge className="bg-slate-100 text-slate-700 border-slate-300 text-[10px] font-bold">
              {rows.length} registro{rows.length === 1 ? '' : 's'}
            </Badge>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleRetry}
          disabled={isLoading}
          className="h-7 text-[11px] font-bold text-slate-700 border-slate-300 hover:bg-slate-100"
          aria-label="Atualizar lista de retrabalhos do lote"
        >
          <RefreshCcw className={`w-3.5 h-3.5 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {error ? (
        <div className="flex items-start gap-2 p-3 rounded-md bg-rose-50 border border-rose-300 text-rose-900 text-xs">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">{error}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRetry}
              className="mt-2 h-7 text-[11px] font-bold text-rose-800 border-rose-300 bg-white hover:bg-rose-100"
            >
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : isLoading ? (
        <div className="space-y-2" data-testid="rework-items-loading">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-2/3" />
        </div>
      ) : rows.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-6 text-center"
          data-testid="rework-items-empty"
        >
          <PackageOpen className="w-7 h-7 text-slate-300 mb-2" />
          <p className="text-xs font-bold text-slate-600">
            Nenhum retrabalho registrado para este lote
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Use o botão de adicionar item para registrar o primeiro retrabalho.
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-slate-200 overflow-hidden">
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200">
                <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
                  <th className="px-2 py-2 font-bold">Material Final</th>
                  <th className="px-2 py-2 font-bold text-right">Quantidade</th>
                  <th className="px-2 py-2 font-bold">Unidade</th>
                  <th className="px-2 py-2 font-bold">Centro Trab.</th>
                  <th className="px-2 py-2 font-bold text-right">Custo</th>
                  <th className="px-2 py-2 font-bold">Roteiro / Observação</th>
                  <th className="px-2 py-2 font-bold">Status</th>
                  <th className="px-2 py-2 font-bold">Registro</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0 bg-white">
                    <td className="px-2 py-2 font-mono font-bold text-slate-900">
                      {r.material_code}
                      {r.material_description ? (
                        <span className="block font-sans font-normal text-[10px] text-slate-500">
                          {r.material_description}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-slate-800">
                      {formatQty(r.rework_quantity)}
                    </td>
                    <td className="px-2 py-2 text-slate-700">{r.unit || '--'}</td>
                    <td className="px-2 py-2 font-mono text-slate-700">
                      {r.rework_center_code || '--'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-slate-800">
                      {formatCost(r.rework_cost)}
                    </td>
                    <td className="px-2 py-2 text-slate-700 max-w-[220px]">
                      <span className="block font-medium text-slate-800">
                        {r.rework_operation || '--'}
                      </span>
                      {r.rework_notes ? (
                        <span className="block text-[10px] text-slate-500 whitespace-pre-wrap">
                          {r.rework_notes}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-2 py-2">
                      <Badge
                        className={`text-[9px] font-bold border ${
                          STATUS_CLASSES[r.status] || 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {STATUS_LABELS[r.status] || r.status}
                      </Badge>
                    </td>
                    <td className="px-2 py-2 font-mono text-slate-600 whitespace-nowrap">
                      {formatDateTime(r.created)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  )
}
