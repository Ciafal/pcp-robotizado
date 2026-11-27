import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import { StockHistoryFilterState } from '../../types/pcp-stock-history'
import { saveSavedQuery } from '../../services/pcp-stock-history-service'
import { toast } from '../../hooks/use-toast'
import { BookmarkPlus, Check } from 'lucide-react'

interface StockSaveQueryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  filtros: StockHistoryFilterState
  visao: 'SINTETICA' | 'ANALITICA'
}

export const StockSaveQueryModal: React.FC<StockSaveQueryModalProps> = ({
  open,
  onOpenChange,
  filtros,
  visao,
}) => {
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Informe um nome descritivo para identificar a consulta salva.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const res = await saveSavedQuery({
        nome: nome.trim(),
        descricao: descricao.trim() || undefined,
        filtros_json: filtros,
        visao,
      })

      if (res) {
        toast({
          title: 'Consulta salva!',
          description: `"${nome}" foi gravada com sucesso nos seus favoritos.`,
        })
        setNome('')
        setDescricao('')
        onOpenChange(false)
      } else {
        toast({
          title: 'Aviso',
          description: 'Consulta favoritada em memória temporária da sessão.',
        })
        onOpenChange(false)
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full p-6 bg-white">
        <DialogHeader className="pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <BookmarkPlus className="w-5 h-5 text-[#004c97]" />
            <DialogTitle className="text-base font-bold text-slate-900">
              Salvar Consulta de Estoque
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-600">
            Grave os filtros e a visão atual para reutilização ágil nos próximos fechamentos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-3 my-3">
          <div>
            <Label
              htmlFor="nome-consulta"
              className="text-xs font-semibold text-slate-700 block mb-1"
            >
              Nome da Consulta *
            </Label>
            <Input
              id="nome-consulta"
              type="text"
              placeholder="Ex: Posição Semanal MP L1 & L2"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="text-xs h-9 bg-white"
              required
            />
          </div>

          <div>
            <Label
              htmlFor="desc-consulta"
              className="text-xs font-semibold text-slate-700 block mb-1"
            >
              Descrição (opcional)
            </Label>
            <Textarea
              id="desc-consulta"
              placeholder="Notas sobre o objetivo deste relatório..."
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={2}
              className="text-xs bg-white resize-none"
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 space-y-1">
            <div>
              <strong>Visão:</strong> {visao === 'SINTETICA' ? 'Sintética' : 'Analítica'}
            </div>
            <div>
              <strong>Empresa / Grupo:</strong> {filtros.empresa} / {filtros.grupo_estoque}
            </div>
            <div>
              <strong>Periodicidade:</strong> {filtros.periodicidade} (
              {filtros.criterio_consolidacao})
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs text-slate-700"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="text-xs bg-[#004c97] hover:bg-[#003870] text-white"
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              {saving ? 'Gravando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
