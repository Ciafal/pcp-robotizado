import React, { useEffect, useState } from 'react'
import { pb } from '../../lib/pocketbase/client'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Checkbox } from '../../components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import { StockHistoryParamRecord } from '../../types/pcp-stock-history'
import {
  getStockHistoryParameters,
  saveStockHistoryParameter,
} from '../../services/pcp-stock-history-service'
import { formatTons3Decimals } from '../../lib/formatters-ptbr'
import { SlidersHorizontal, Plus, Edit2, ShieldCheck, Clock, Loader2 } from 'lucide-react'
import { toast } from '../../hooks/use-toast'

/** Registro de log de auditoria gravado por logStockHistoryAudit (pcp_audit_logs). */
interface AuditLogRow {
  id: string
  created?: string
  action: string
  screen?: string
  outcome: string
  user_email?: string
  details?: Record<string, any>
}

const AUDIT_COLLECTION = 'pcp_audit_logs'

export const StockHistoryParametrizacaoPage: React.FC = () => {
  const [params, setParams] = useState<StockHistoryParamRecord[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'GRUPOS' | 'HORARIO' | 'AUDITORIA'>('GRUPOS')

  // Modal de Edição de Parâmetro
  const [modalOpen, setModalOpen] = useState(false)
  const [editingParam, setEditingParam] = useState<Partial<StockHistoryParamRecord> | null>(null)
  const [saving, setSaving] = useState(false)

  // Campos de Horário de Captura Diária SAP (parametro tipo CAPTURA persistido)
  const [horarioCaptura, setHorarioCaptura] = useState('23:00')
  const [capturaParam, setCapturaParam] = useState<StockHistoryParamRecord | null>(null)
  const [savingHorario, setSavingHorario] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const [pRes, aRes] = await Promise.all([
        getStockHistoryParameters(),
        pb
          .collection(AUDIT_COLLECTION)
          .getList<AuditLogRow>(1, 50, {
            filter: "module = 'PCP_HISTORICO_ESTOQUE'",
            sort: '-created',
          })
          .then((r) => r.items)
          .catch(() => [] as AuditLogRow[]),
      ])
      setParams(pRes)
      setAuditLogs(aRes)

      const captura = pRes.find((p) => p.tipo_parametro === 'CAPTURA')
      setCapturaParam(captura || null)
      if (captura?.horario_captura) setHorarioCaptura(captura.horario_captura)
    } catch (err: any) {
      console.error('Erro ao carregar parametrização:', err)
      toast({
        title: 'Erro ao carregar parametrização',
        description: err?.message || 'Falha inesperada.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleOpenNew = () => {
    setEditingParam({
      tipo_parametro: 'CLASSIFICACAO',
      codigo: '',
      nome: '',
      empresa: 'CIAFAL',
      ordem: params.length + 1,
      estoque_minimo_t: 0,
      estoque_maximo_t: 0,
      estoque_ideal_t: 0,
      ativo: true,
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (p: StockHistoryParamRecord) => {
    setEditingParam({ ...p })
    setModalOpen(true)
  }

  const handleSaveParam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingParam || !editingParam.codigo?.trim() || !editingParam.nome?.trim()) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Código e Nome/Descrição são campos indispensáveis.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const res = await saveStockHistoryParameter({
        ...editingParam,
        codigo: editingParam.codigo.trim(),
        nome: editingParam.nome.trim(),
        ordem: Number(editingParam.ordem) || 1,
        ativo: editingParam.ativo ?? true,
      })
      if (!res.success) {
        toast({
          title: 'Erro ao salvar parâmetro',
          description: res.error || 'Falha na gravação.',
          variant: 'destructive',
        })
        return
      }
      toast({
        title: 'Parâmetro gravado',
        description: 'Regra de estoque atualizada com log de auditoria registrado.',
      })
      setModalOpen(false)
      setEditingParam(null)
      await loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar parâmetro',
        description: err?.message || 'Falha inesperada.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Gravação real do horário de captura: cria/atualiza um parâmetro do tipo CAPTURA
  const handleSaveHorario = async () => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horarioCaptura)) {
      toast({
        title: 'Horário inválido',
        description: 'Informe um horário no formato HH:MM (24h).',
        variant: 'destructive',
      })
      return
    }

    setSavingHorario(true)
    try {
      const res = await saveStockHistoryParameter({
        ...(capturaParam ? { id: capturaParam.id } : {}),
        tipo_parametro: 'CAPTURA',
        codigo: capturaParam?.codigo || 'CAPTURA_SAP_DIARIA',
        nome: capturaParam?.nome || 'Captura Noturna SAP',
        ordem: capturaParam?.ordem || 1,
        ativo: true,
        horario_captura: horarioCaptura,
      })
      if (!res.success) {
        toast({
          title: 'Erro ao salvar horário de captura',
          description: res.error || 'Falha na gravação.',
          variant: 'destructive',
        })
        return
      }
      toast({
        title: 'Horário de Captura Atualizado',
        description: `O job diário de snapshots está parametrizado para às ${horarioCaptura} (Horário de Brasília).`,
      })
      await loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar horário de captura',
        description: err?.message || 'Falha inesperada.',
        variant: 'destructive',
      })
    } finally {
      setSavingHorario(false)
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-5 bg-slate-50 min-h-dvh">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#004c97] text-white">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Parametrização de Histórico de Estoque
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Governança de grupos de estoque, regras de classificação, limites e agendamento de
              captura SAP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'GRUPOS' && (
            <Button
              variant="default"
              size="sm"
              onClick={handleOpenNew}
              className="h-8 text-xs font-semibold bg-[#004c97] hover:bg-[#003870] text-white"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Novo Parâmetro / Grupo
            </Button>
          )}
        </div>
      </div>

      {/* Navegação entre Abas */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('GRUPOS')}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'GRUPOS'
              ? 'border-[#004c97] text-[#004c97]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Grupos e Classificações ({params.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('HORARIO')}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'HORARIO'
              ? 'border-[#004c97] text-[#004c97]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Periodicidade e Captura SAP
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('AUDITORIA')}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'AUDITORIA'
              ? 'border-[#004c97] text-[#004c97]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Logs de Auditoria ({auditLogs.length})
        </button>
      </div>

      {/* ABA 1: Grupos e Classificações */}
      {activeTab === 'GRUPOS' && (
        <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Regras Cadastradas de Estoque
            </span>
            <span className="text-xs text-slate-500">
              Validação ativa: bloqueio automático em caso de sobreposição conflitante.
            </span>
          </div>

          {loading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="w-4 h-4 animate-spin" />
              Carregando parâmetros...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="p-3">Ordem</th>
                    <th className="p-3">Empresa</th>
                    <th className="p-3">Código</th>
                    <th className="p-3">Nome / Classificação</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3 text-right">Estoque Ideal (t)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {params.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        Nenhum parâmetro cadastrado no momento.
                      </td>
                    </tr>
                  ) : (
                    params.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-slate-500">{p.ordem}</td>
                        <td className="p-3 font-semibold text-slate-800">{p.empresa || '—'}</td>
                        <td className="p-3 font-mono text-[#004c97] font-semibold">{p.codigo}</td>
                        <td className="p-3 font-medium text-slate-900">{p.nome}</td>
                        <td className="p-3 text-slate-600">{p.tipo_parametro}</td>
                        <td className="p-3 text-right font-mono font-bold">
                          {formatTons3Decimals(p.estoque_ideal_t ?? 0)}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              p.ativo
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.ativo ? 'ATIVO' : 'INATIVO'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(p)}
                            aria-label={`Editar parâmetro ${p.codigo}`}
                            className="h-7 w-7 text-slate-600 hover:text-blue-600"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ABA 2: Horário e Captura SAP */}
      {activeTab === 'HORARIO' && (
        <Card className="p-6 bg-white border-slate-200 shadow-sm max-w-2xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Clock className="w-5 h-5 text-[#004c97]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Agendamento de Captura Noturna SAP
              </h2>
              <p className="text-xs text-slate-500">
                Define o horário de execução do job diário (cronAdd) para consolidação imutável dos
                saldos. O valor é persistido como parâmetro do tipo CAPTURA.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Label
                htmlFor="horario-job"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Horário de Fechamento Noturno (America/Sao_Paulo)
              </Label>
              <Input
                id="horario-job"
                type="time"
                value={horarioCaptura}
                onChange={(e) => setHorarioCaptura(e.target.value)}
                className="w-48 h-9 text-xs bg-white"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Padrão Ciafal: 23:00 (fechamento oficial do dia útil para gravação de snapshot
                imutável).
              </span>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg text-xs text-slate-700 space-y-1">
              <div className="font-bold text-[#004c97] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Garantia de Rastreabilidade e Não Sobrescrita</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Cada execução cria registros novos na coleção{' '}
                <code>pcp_stock_history_snapshots</code> com índice único composto. Sobrescrita de
                posições anteriores é terminantemente impedida pelo modelo imutável.
              </p>
            </div>

            <div className="pt-2">
              <Button
                variant="default"
                size="sm"
                onClick={handleSaveHorario}
                disabled={savingHorario}
                className="h-8 text-xs bg-[#004c97] hover:bg-[#003870] text-white"
              >
                {savingHorario ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  'Atualizar Horário de Captura'
                )}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ABA 3: Logs de Auditoria (fonte real: pcp_audit_logs, module = PCP_HISTORICO_ESTOQUE) */}
      {activeTab === 'AUDITORIA' && (
        <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Trilha de Auditoria (Parâmetros e Capturas SAP deste módulo)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="p-3">Data/Hora</th>
                  <th className="p-3">Ação</th>
                  <th className="p-3">Tela</th>
                  <th className="p-3">Usuário</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400">
                      Nenhum registro de auditoria disponível no momento.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono text-slate-600">
                        {l.created ? new Date(l.created).toLocaleString('pt-BR') : '—'}
                      </td>
                      <td className="p-3 font-semibold text-slate-800">{l.action}</td>
                      <td className="p-3 text-slate-600 font-mono">{l.screen || '—'}</td>
                      <td className="p-3 font-medium text-slate-900">{l.user_email || '—'}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            l.outcome === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {l.outcome === 'SUCCESS' ? 'SUCESSO' : l.outcome}
                        </span>
                      </td>
                      <td
                        className="p-3 text-slate-500 font-mono text-[11px] max-w-xs truncate"
                        title={JSON.stringify(l.details || {})}
                      >
                        {JSON.stringify(l.details || {})}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal de Criação / Edição de Parâmetro */}
      {modalOpen && editingParam && (
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-lg w-full p-6 bg-white">
            <DialogHeader className="pb-3 border-b border-slate-200">
              <DialogTitle className="text-base font-bold text-slate-900">
                {editingParam.id ? 'Editar Parâmetro de Estoque' : 'Novo Parâmetro de Estoque'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-600">
                Configure a regra de classificação ou grupo para o PCP Robotizado.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveParam} className="space-y-3 my-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label
                    htmlFor="param-empresa"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Empresa
                  </Label>
                  <Input
                    id="param-empresa"
                    value={editingParam.empresa || ''}
                    onChange={(e) => setEditingParam({ ...editingParam, empresa: e.target.value })}
                    className="text-xs h-8 bg-white"
                    autoComplete="off"
                  />
                </div>

                <div>
                  <Label
                    htmlFor="param-tipo"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Tipo de Parâmetro *
                  </Label>
                  <Select
                    value={editingParam.tipo_parametro || 'CLASSIFICACAO'}
                    onValueChange={(v) =>
                      setEditingParam({
                        ...editingParam,
                        tipo_parametro: v as StockHistoryParamRecord['tipo_parametro'],
                      })
                    }
                  >
                    <SelectTrigger id="param-tipo" className="h-8 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GRUPO" className="text-xs">
                        Grupo
                      </SelectItem>
                      <SelectItem value="CLASSIFICACAO" className="text-xs">
                        Classificação
                      </SelectItem>
                      <SelectItem value="REGRA" className="text-xs">
                        Regra
                      </SelectItem>
                      <SelectItem value="CAPTURA" className="text-xs">
                        Captura
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label
                  htmlFor="param-codigo"
                  className="text-xs font-semibold text-slate-700 block mb-1"
                >
                  Código Identificador *
                </Label>
                <Input
                  id="param-codigo"
                  value={editingParam.codigo || ''}
                  onChange={(e) => setEditingParam({ ...editingParam, codigo: e.target.value })}
                  placeholder="Ex: CIAFAL_MP_L1"
                  className="text-xs h-8 bg-white font-mono"
                  autoComplete="off"
                  required
                />
              </div>

              <div>
                <Label
                  htmlFor="param-nome"
                  className="text-xs font-semibold text-slate-700 block mb-1"
                >
                  Nome / Rótulo de Exibição *
                </Label>
                <Input
                  id="param-nome"
                  value={editingParam.nome || ''}
                  onChange={(e) => setEditingParam({ ...editingParam, nome: e.target.value })}
                  placeholder="Ex: Matéria-prima L1"
                  className="text-xs h-8 bg-white"
                  autoComplete="off"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label
                    htmlFor="param-min"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Estoque Mínimo (t)
                  </Label>
                  <Input
                    id="param-min"
                    type="number"
                    step="0.001"
                    inputMode="decimal"
                    value={editingParam.estoque_minimo_t ?? 0}
                    onChange={(e) =>
                      setEditingParam({
                        ...editingParam,
                        estoque_minimo_t: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="text-xs h-8 bg-white font-mono"
                  />
                </div>

                <div>
                  <Label
                    htmlFor="param-ideal"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Estoque Ideal (t)
                  </Label>
                  <Input
                    id="param-ideal"
                    type="number"
                    step="0.001"
                    inputMode="decimal"
                    value={editingParam.estoque_ideal_t ?? 0}
                    onChange={(e) =>
                      setEditingParam({
                        ...editingParam,
                        estoque_ideal_t: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="text-xs h-8 bg-white font-mono"
                  />
                </div>

                <div>
                  <Label
                    htmlFor="param-max"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Estoque Máximo (t)
                  </Label>
                  <Input
                    id="param-max"
                    type="number"
                    step="0.001"
                    inputMode="decimal"
                    value={editingParam.estoque_maximo_t ?? 0}
                    onChange={(e) =>
                      setEditingParam({
                        ...editingParam,
                        estoque_maximo_t: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="text-xs h-8 bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <Label
                    htmlFor="param-ordem"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Ordem de Exibição
                  </Label>
                  <Input
                    id="param-ordem"
                    type="number"
                    inputMode="numeric"
                    value={editingParam.ordem ?? 1}
                    onChange={(e) =>
                      setEditingParam({ ...editingParam, ordem: parseInt(e.target.value, 10) || 1 })
                    }
                    className="text-xs h-8 bg-white font-mono"
                  />
                </div>

                <div className="flex items-center gap-2 pb-1.5">
                  <Checkbox
                    id="param-ativo"
                    checked={editingParam.ativo ?? true}
                    onCheckedChange={(checked) =>
                      setEditingParam({ ...editingParam, ativo: checked === true })
                    }
                  />
                  <Label htmlFor="param-ativo" className="text-xs font-semibold text-slate-700">
                    Parâmetro ativo
                  </Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalOpen(false)}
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
                  {saving ? 'Gravando...' : 'Salvar Parâmetro'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
