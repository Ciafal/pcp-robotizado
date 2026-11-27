import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog'
import { Button } from '../ui/button'
import { formatTons3Decimals } from '../../lib/formatters-ptbr'
import { StockHistorySnapshotRecord } from '../../types/pcp-stock-history'
import { X, Layers, Database, AlertCircle } from 'lucide-react'

interface StockCardDrilldownModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cardKey: string
  cardTitle: string
  snapshots: StockHistorySnapshotRecord[]
  dataReferencia: string
}

export const StockCardDrilldownModal: React.FC<StockCardDrilldownModalProps> = ({
  open,
  onOpenChange,
  cardKey,
  cardTitle,
  snapshots,
  dataReferencia,
}) => {
  // Filtra registros que compõem o card selecionado
  const itensRelevantes = snapshots.filter((s) => {
    if (s.data_referencia !== dataReferencia) return false

    if (cardKey === 'estoque_total') return true
    if (cardKey === 'estoque_ciafal') return s.empresa === 'CIAFAL' && !s.terceiro
    if (cardKey === 'estoque_terceiros')
      return Boolean(s.terceiro) || s.grupo_estoque.includes('TERCEIROS')
    if (cardKey === 'estoque_arcelor')
      return s.empresa === 'ARCELOR' || s.grupo_estoque.includes('ARCELOR')
    if (cardKey === 'estoque_vallourec')
      return s.empresa === 'VALLOUREC' || s.grupo_estoque.includes('VALLOUREC')
    if (cardKey === 'estoque_livre') return s.situacao_estoque === 'utilizacao_livre'
    if (cardKey === 'estoque_bloqueado') return s.situacao_estoque === 'bloqueado'
    if (cardKey === 'estoque_cq') return s.situacao_estoque === 'controle_qualidade'
    if (cardKey === 'estoque_transito') return s.situacao_estoque === 'transito_te'
    return true
  })

  const totalTons = itensRelevantes.reduce(
    (acc, curr) => acc + Number(curr.quantidade_toneladas || 0),
    0,
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-[1300px] max-h-[90vh] flex flex-col p-6 bg-white overflow-hidden">
        <DialogHeader className="pb-3 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#004c97]" />
              <DialogTitle className="text-lg font-bold text-slate-900">
                Detalhamento: {cardTitle}
              </DialogTitle>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Posição de Referência</span>
              <span className="text-sm font-bold text-[#004c97] font-mono">
                {dataReferencia ? dataReferencia.split('-').reverse().join('/') : '—'}
              </span>
            </div>
          </div>
          <DialogDescription className="text-xs text-slate-600 mt-1">
            Visualização ampliada (área útil expandida) contendo registros disponíveis por empresa,
            centro, depósito, código SAP, lote e situação. Total apurado neste detalhamento:{' '}
            <strong>{formatTons3Decimals(totalTons)}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto my-3 border border-slate-200 rounded-md">
          {itensRelevantes.length === 0 ? (
            <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center">
              <Database className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-semibold">
                Sem registros analíticos detalhados nesta data
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                Quando a carga de dados for apenas consolidada por grupo, os dados a nível de lote e
                código SAP serão populados na próxima captura RFC do SAP. Nunca inventamos registros
                fictícios.
              </p>
            </div>
          ) : (
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-100 text-slate-700 font-semibold border-b border-slate-300">
                <tr>
                  <th className="p-2 border-r border-slate-200">Empresa</th>
                  <th className="p-2 border-r border-slate-200">Centro</th>
                  <th className="p-2 border-r border-slate-200">Depósito</th>
                  <th className="p-2 border-r border-slate-200">Código SAP</th>
                  <th className="p-2 border-r border-slate-200">Descrição do Material</th>
                  <th className="p-2 border-r border-slate-200">Lote</th>
                  <th className="p-2 border-r border-slate-200">Tipo</th>
                  <th className="p-2 border-r border-slate-200">Situação</th>
                  <th className="p-2 text-right">Qtd (t)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itensRelevantes.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-slate-50">
                    <td className="p-2 border-r border-slate-100 font-medium">{row.empresa}</td>
                    <td className="p-2 border-r border-slate-100">{row.centro}</td>
                    <td className="p-2 border-r border-slate-100">{row.deposito}</td>
                    <td className="p-2 border-r border-slate-100 font-mono font-semibold text-slate-900">
                      {row.codigo_sap || '—'}
                    </td>
                    <td
                      className="p-2 border-r border-slate-100 max-w-[260px] truncate"
                      title={row.descricao_material}
                    >
                      {row.descricao_material || 'Consolidado da Linha/Grupo'}
                    </td>
                    <td className="p-2 border-r border-slate-100 font-mono text-slate-600">
                      {row.lote || '—'}
                    </td>
                    <td className="p-2 border-r border-slate-100">{row.tipo_material}</td>
                    <td className="p-2 border-r border-slate-100">
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 font-medium">
                        {row.situacao_estoque}
                      </span>
                    </td>
                    <td className="p-2 text-right font-mono font-bold text-slate-900">
                      {formatTons3Decimals(row.quantidade_toneladas)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Exibindo {itensRelevantes.length} registros correspondentes à regra do indicador.
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs text-slate-700 border-slate-300"
          >
            Fechar Janela
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
