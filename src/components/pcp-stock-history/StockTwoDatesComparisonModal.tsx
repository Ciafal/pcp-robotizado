import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog'
import { Button } from '../ui/button'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Card } from '../ui/card'
import { MatrizLinhaHierarquia } from '../../types/pcp-stock-history'
import { compareTwoDates } from '../../services/pcp-stock-history-service'
import { formatTons3Decimals, formatPercentPtBr } from '../../lib/formatters-ptbr'
import { ArrowRight, TrendingUp, TrendingDown, Minus, GitCompare, Calendar } from 'lucide-react'

interface StockTwoDatesComparisonModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  matriz: { linhas: MatrizLinhaHierarquia[]; datas: string[] }
  datasDisponiveis: string[]
}

export const StockTwoDatesComparisonModal: React.FC<StockTwoDatesComparisonModalProps> = ({
  open,
  onOpenChange,
  matriz,
  datasDisponiveis,
}) => {
  const [dataInicial, setDataInicial] = useState<string>(
    datasDisponiveis.length > 1 ? datasDisponiveis[0] : datasDisponiveis[0] || '',
  )
  const [dataFinal, setDataFinal] = useState<string>(
    datasDisponiveis.length > 1
      ? datasDisponiveis[datasDisponiveis.length - 1]
      : datasDisponiveis[0] || '',
  )

  const formatBr = (iso: string) => {
    if (!iso) return '—'
    const parts = iso.split('-')
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso
  }

  const resultado = compareTwoDates(matriz, dataInicial, dataFinal)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-full p-6 bg-white overflow-hidden">
        <DialogHeader className="pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-[#004c97]" />
            <DialogTitle className="text-lg font-bold text-slate-900">
              Análise Comparativa entre 2 Datas
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-600">
            Compare duas posições de fechamento de estoque. Diferenciamos estritamente zero de
            ausência de dados, e variações sem base inicial são identificadas como "não aplicável".
          </DialogDescription>
        </DialogHeader>

        {/* Seleção de Datas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div>
            <Label
              htmlFor="comp-data-ini"
              className="text-xs font-semibold text-slate-700 block mb-1"
            >
              Data Inicial (Base)
            </Label>
            <Select value={dataInicial} onValueChange={setDataInicial}>
              <SelectTrigger id="comp-data-ini" className="h-9 bg-white text-xs">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {datasDisponiveis.map((d) => (
                  <SelectItem key={`ini_${d}`} value={d} className="text-xs font-mono">
                    {formatBr(d)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label
              htmlFor="comp-data-fim"
              className="text-xs font-semibold text-slate-700 block mb-1"
            >
              Data Final (Comparada)
            </Label>
            <Select value={dataFinal} onValueChange={setDataFinal}>
              <SelectTrigger id="comp-data-fim" className="h-9 bg-white text-xs">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {datasDisponiveis.map((d) => (
                  <SelectItem key={`fim_${d}`} value={d} className="text-xs font-mono">
                    {formatBr(d)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Painel de Resultados */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
          <Card className="p-3 border-slate-200 bg-white">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Estoque Inicial ({formatBr(dataInicial)})
            </span>
            <div className="text-base font-bold text-slate-900 font-mono">
              {resultado.has_data_inicial
                ? formatTons3Decimals(resultado.estoque_inicial_t)
                : 'Sem Informação'}
            </div>
          </Card>

          <Card className="p-3 border-slate-200 bg-white">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Estoque Final ({formatBr(dataFinal)})
            </span>
            <div className="text-base font-bold text-slate-900 font-mono">
              {resultado.has_data_final
                ? formatTons3Decimals(resultado.estoque_final_t)
                : 'Sem Informação'}
            </div>
          </Card>

          <Card className="p-3 border-slate-200 bg-white">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Variação Absoluta
            </span>
            <div className="text-base font-bold text-slate-900 font-mono flex items-center gap-1.5">
              {resultado.direcao_variacao === 'AUMENTO' && (
                <TrendingUp className="w-4 h-4 text-blue-600 shrink-0" />
              )}
              {resultado.direcao_variacao === 'REDUCAO' && (
                <TrendingDown className="w-4 h-4 text-slate-600 shrink-0" />
              )}
              {resultado.direcao_variacao === 'ESTABILIDADE' && (
                <Minus className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <span>
                {formatTons3Decimals(resultado.variacao_absoluta_t, { includeSign: true })}
              </span>
            </div>
          </Card>

          <Card className="p-3 border-slate-200 bg-white">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Variação Percentual
            </span>
            <div className="text-base font-bold text-slate-900 font-mono">
              {resultado.variacao_percentual !== null
                ? formatPercentPtBr(resultado.variacao_percentual)
                : 'não aplicável (inicial = 0)'}
            </div>
          </Card>

          <Card className="p-3 border-slate-200 bg-white">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Estoque Médio
            </span>
            <div className="text-base font-bold text-slate-900 font-mono">
              {formatTons3Decimals(resultado.estoque_medio_t)}
            </div>
          </Card>

          <Card className="p-3 border-slate-200 bg-white">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Faixa Min / Max
            </span>
            <div className="text-xs font-bold text-slate-800 font-mono">
              Min: {formatTons3Decimals(resultado.menor_estoque_t)}
              <br />
              Max: {formatTons3Decimals(resultado.maior_estoque_t)}
            </div>
          </Card>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs text-slate-700"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
