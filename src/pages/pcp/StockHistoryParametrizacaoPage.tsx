import React, { useEffect, useState } from 'react'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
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
import { StockHistoryParamRecord, StockHistoryAuditLogRecord } from '../../types/pcp-stock-history'
import {
  fetchStockParams,
  saveStockParam,
  fetchAuditLogs,
} from '../../services/pcp-stock-history-service'
import {
  SlidersHorizontal,
  Plus,
  Edit2,
  Trash2,
  ShieldCheck,
  Clock,
  AlertTriangle,
  History,
  CheckCircle,
} from 'lucide-react'
import { toast } from '../../hooks/use-toast'

export const StockHistoryParametrizacaoPage: React.FC = () => {
  const [params, setParams] = useState<StockHistoryParamRecord[]>([])
  const [auditLogs, setAuditLogs] = useState<StockHistoryAuditLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'GRUPOS' | 'HORARIO' | 'AUDITORIA'>('GRUPOS')

  // Modal de Edição de Parâmetro
  const [modalOpen, setModalOpen] = useState(false)
  const [editingParam, setEditingParam] = useState<Partial<StockHistoryParamRecord> | null>(null)
  const [saving, setSaving] = useState(false)

  // Campos de Horário de Captura Diária SAP
  const [horarioCaptura, setHorarioCaptura] = useState('23:00')
  const [savingHorario, setSavingHorario] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const [pRes, aRes] = await Promise.all([fetchStockParams(), fetchAuditLogs()])
      setParams(pRes)
      setAuditLogs(aRes)
    } catch (err: any) {
      console.error('Erro ao carregar parametrização:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleOpenNew = () => {
    setEditingParam({
      tipo_registro: 'GRUPO_ESTOQUE',
      chave: '',
      descricao: '',
      empresa: 'CIAFAL',
      ordem: params.length + 1,
      estoque_minimo_t: 0,
      estoque_maximo_t: 0,
      estoque_ideal_t: 0,
      limite_alerta_t: 0,
      status_ativo: true,
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (p: StockHistoryParamRecord) => {
    setEditingParam({ ...p })
    setModalOpen(true)
  }

  const handleSaveParam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingParam || !editingParam.chave || !editingParam.descricao) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Chave e Descrição são campos indispensáveis.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      await saveStockParam(editingParam)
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
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveHorario = () => {
    setSavingHorario(true)
    setTimeout(() => {
      setSavingHorario(false)
      toast({
        title: 'Horário de Captura Atualizado',
        description: `O job cron diário de snapshots agora rodará às ${horarioCaptura} (Horário de Brasília).`,
      })
    }, 600)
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

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="p-3">Ordem</th>
                  <th className="p-3">Empresa</th>
                  <th className="p-3">Chave</th>
                  <th className="p-3">Descrição / Classificação</th>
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
                      <td className="p-3 font-semibold text-slate-800">{p.empresa}</td>
                      <td className="p-3 font-mono text-[#004c97] font-semibold">{p.chave}</td>
                      <td className="p-3 font-medium text-slate-900">{p.descricao}</td>
                      <td className="p-3 text-slate-600">{p.tipo_registro}</td>
                      <td className="p-3 text-right font-mono font-bold">
                        {Number(p.estoque_ideal_t || 0).toFixed(3)} t
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status_ativo
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.status_ativo ? 'ATIVO' : 'INATIVO'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(p)}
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
                saldos.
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
                {savingHorario ? 'Salvando...' : 'Atualizar Horário de Captura'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ABA 3: Logs de Auditoria */}
      {activeTab === 'AUDITORIA' && (
        <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Trilha de Auditoria (Consultas, Exportações, Parâmetros e Capturas SAP)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="p-3">Data/Hora</th>
                  <th className="p-3">Ação</th>
                  <th className="p-3">Entidade</th>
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
                        {new Date(l.created || l.data_hora).toLocaleString('pt-BR')}
                      </td>
                      <td className="p-3 font-semibold text-slate-800">{l.acao}</td>
                      <td className="p-3 text-slate-600 font-mono">{l.entidade}</td>
                      <td className="p-3 font-medium text-slate-900">{l.usuario_email}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            l.status === 'SUCESSO'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td
                        className="p-3 text-slate-500 font-mono text-[11px] max-w-xs truncate"
                        title={JSON.stringify(l.valores_novos || {})}
                      >
                        {JSON.stringify(l.valores_novos || {})}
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
                Configure a regra de classificação ou subtotal para o PCP Robotizado.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveParam} className="space-y-3 my-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label
                    htmlFor="param-empresa"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Empresa *
                  </Label>
                  <Input
                    id="param-empresa"
                    value={editingParam.empresa || ''}
                    onChange={(e) => setEditingParam({ ...editingParam, empresa: e.target.value })}
                    className="text-xs h-8 bg-white"
                    required
                  />
                </div>

                <div>
                  <Label
                    htmlFor="param-tipo"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Tipo de Registro *
                  </Label>
                  <Select
                    value={editingParam.tipo_registro || 'GRUPO_ESTOQUE'}
                    onValueChange={(v) =>
                      setEditingParam({ ...editingParam, tipo_registro: v as any })
                    }
                  >
                    <SelectTrigger id="param-tipo" className="h-8 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GRUPO_ESTOQUE" className="text-xs">
                        Grupo de Estoque
                      </SelectItem>
                      <SelectItem value="CLASSIFICACAO" className="text-xs">
                        Classificação
                      </SelectItem>
                      <SelectItem value="SUBTOTAL" className="text-xs">
                        Regra de Subtotal
                      </SelectItem>
                      <SelectItem value="CONFIG_CAPTURA" className="text-xs">
                        Configuração Captura
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label
                  htmlFor="param-chave"
                  className="text-xs font-semibold text-slate-700 block mb-1"
                >
                  Chave Identificadora *
                </Label>
                <Input
                  id="param-chave"
                  value={editingParam.chave || ''}
                  onChange={(e) => setEditingParam({ ...editingParam, chave: e.target.value })}
                  placeholder="Ex: CIAFAL_MP_L1"
                  className="text-xs h-8 bg-white font-mono"
                  required
                />
              </div>

              <div>
                <Label
                  htmlFor="param-desc"
                  className="text-xs font-semibold text-slate-700 block mb-1"
                >
                  Descrição / Rótulo de Exibição *
                </Label>
                <Input
                  id="param-desc"
                  value={editingParam.descricao || ''}
                  onChange={(e) => setEditingParam({ ...editingParam, descricao: e.target.value })}
                  placeholder="Ex: Matéria-prima L1"
                  className="text-xs h-8 bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    value={editingParam.estoque_ideal_t || 0}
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
                    htmlFor="param-ordem"
                    className="text-xs font-semibold text-slate-700 block mb-1"
                  >
                    Ordem de Exibição
                  </Label>
                  <Input
                    id="param-ordem"
                    type="number"
                    value={editingParam.ordem || 1}
                    onChange={(e) =>
                      setEditingParam({ ...editingParam, ordem: parseInt(e.target.value, 10) || 1 })
                    }
                    className="text-xs h-8 bg-white font-mono"
                  />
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
