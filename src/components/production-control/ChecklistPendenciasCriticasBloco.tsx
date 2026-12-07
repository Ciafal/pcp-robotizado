/**
 * Bloco "Pendências críticas do fechamento" do Check-list Fechamento.
 *
 * 4 cards de status clicáveis (COGI, CO1P, Saldos Residuais, Saldos Forno) que abrem,
 * logo abaixo do bloco e SEM navegar para outra página, painéis expansíveis
 * (vários abertos simultaneamente), com ordenar / pesquisar / filtrar / exportar /
 * ver detalhes / "Analisar com IA" por painel / atualizar.
 *
 * Estados visuais obrigatórios por painel: carregando (skeleton), sem ocorrência,
 * com ocorrências (tabela) e falha de integração (nunca "0 pendências").
 * Cores vinculadas ao status real: verde OK, amarelo atenção, vermelho crítico,
 * cinza sem dados. Vermelho nunca decorativo.
 */

import React, { useMemo, useState, useEffect, useCallback } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  ListChecks,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  CriticalTopicId,
  TopicResultado,
  PendenciaCriticaRegistro,
  SaldoRegistro,
  TopicRegistro,
  TOPIC_LABELS,
  formatDateTimePtBr,
  formatNumeroPtBr,
  formatTempoAberto,
} from '@/services/checklist-critical-pendencies-service'

interface Props {
  resultados: Record<CriticalTopicId, TopicResultado>
  loading: boolean
  atualizando: boolean
  expanded: Record<CriticalTopicId, boolean>
  onToggle: (topicId: CriticalTopicId) => void
  onAtualizar: () => void
  onAnalisarIaPainel: (topicId: CriticalTopicId) => void
}

const STATUS_META: Record<
  string,
  { label: string; card: string; badge: string; icon: React.ReactNode }
> = {
  OK: {
    label: 'OK',
    card: 'border-green-300 bg-green-50 hover:border-green-400',
    badge: 'bg-green-100 text-green-800 border-green-300',
    icon: <CheckCircle2 className="h-5 w-5 text-green-600" aria-hidden="true" />,
  },
  ATENCAO: {
    label: 'Atenção',
    card: 'border-yellow-300 bg-yellow-50 hover:border-yellow-400',
    badge: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: <AlertTriangle className="h-5 w-5 text-yellow-600" aria-hidden="true" />,
  },
  CRITICO: {
    label: 'Crítico',
    card: 'border-red-300 bg-red-50 hover:border-red-400',
    badge: 'bg-red-100 text-red-800 border-red-300',
    icon: <AlertTriangle className="h-5 w-5 text-red-600" aria-hidden="true" />,
  },
  SEM_DADOS: {
    label: 'Sem dados',
    card: 'border-slate-300 bg-slate-50 hover:border-slate-400',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
    icon: <Clock className="h-5 w-5 text-slate-500" aria-hidden="true" />,
  },
}

const TOPIC_IDS: CriticalTopicId[] = ['COGI', 'CO1P', 'SALDOS_RESIDUAIS', 'SALDOS_FORNO']

const PAGE_SIZE = 50

function isPendencia(r: TopicRegistro): r is PendenciaCriticaRegistro {
  return 'erroSapCodigo' in r
}

export const ChecklistPendenciasCriticasBloco: React.FC<Props> = ({
  resultados,
  loading,
  atualizando,
  expanded,
  onToggle,
  onAtualizar,
  onAnalisarIaPainel,
}) => {
  return (
    <section aria-label="Pendências críticas do fechamento" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <ListChecks className="h-4 w-4 text-[#1e5aa8]" aria-hidden="true" />
          Pendências críticas do fechamento
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={onAtualizar}
          disabled={atualizando}
          className="gap-1.5"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${atualizando ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {atualizando ? 'Atualizando dados do fechamento...' : 'Atualizar tópicos'}
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TOPIC_IDS.map((t) => (
            <Skeleton key={t} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TOPIC_IDS.map((topicId) => {
            const r = resultados[topicId]
            if (!r) return null
            const meta = STATUS_META[r.status] || STATUS_META.SEM_DADOS
            const aberto = expanded[topicId]
            return (
              <button
                key={topicId}
                type="button"
                onClick={() => onToggle(topicId)}
                aria-expanded={aberto}
                aria-controls={`painel-${topicId}`}
                className={`rounded-xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:ring-[#1e5aa8] focus-visible:outline-none ${meta.card}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">
                    {TOPIC_LABELS[topicId]}
                  </span>
                  {meta.icon}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-600">
                    {r.status === 'SEM_DADOS'
                      ? 'Sem dados'
                      : `${r.count} ${r.count === 1 ? 'pendência' : 'pendências'}`}
                  </span>
                  <Badge className={`${meta.badge} border text-[10px]`}>{meta.label}</Badge>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                  <span>Atualizado em {formatDateTimePtBr(r.atualizadoEm)}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${aberto ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            )
          })}
        </div>
      )}

      {TOPIC_IDS.map((topicId) => {
        if (!expanded[topicId]) return null
        return (
          <TopicPainel
            key={topicId}
            topicId={topicId}
            resultado={resultados[topicId]}
            atualizando={atualizando}
            onAnalisarIa={() => onAnalisarIaPainel(topicId)}
            onFechar={() => onToggle(topicId)}
          />
        )
      })}
    </section>
  )
}

// ---------- Painel expansível de um tópico ----------

interface PainelProps {
  topicId: CriticalTopicId
  resultado?: TopicResultado
  atualizando: boolean
  onAnalisarIa: () => void
  onFechar: () => void
}

const TopicPainel: React.FC<PainelProps> = ({
  topicId,
  resultado,
  atualizando,
  onAnalisarIa,
  onFechar,
}) => {
  const { toast } = useToast()
  const [busca, setBusca] = useState('')
  const [sortKey, setSortKey] = useState<string>('tempoAberto')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(1)
  }, [busca, sortKey, sortDir])

  const colunas = useMemo(() => {
    if (topicId === 'SALDOS_RESIDUAIS' || topicId === 'SALDOS_FORNO') {
      const base = [
        { key: 'centro', label: 'Centro' },
        { key: 'material', label: 'Material' },
        { key: 'materialDescricao', label: 'Descrição' },
        { key: 'deposito', label: 'Depósito' },
        { key: 'lote', label: 'Lote' },
        { key: 'quantidade', label: 'Quantidade' },
        { key: 'atualizadoEm', label: 'Últ. atualização' },
      ]
      if (topicId === 'SALDOS_FORNO') {
        return [{ key: 'forno', label: 'Forno' }, ...base.filter((c) => c.key !== 'centro')]
      }
      return base
    }
    return [
      { key: 'ordem', label: 'Ordem' },
      { key: 'material', label: 'Material' },
      { key: 'materialDescricao', label: 'Descrição' },
      { key: 'erroSapCodigo', label: 'Erro SAP' },
      { key: 'mensagem', label: 'Mensagem' },
      { key: 'tempoAberto', label: 'Tempo em aberto' },
      { key: 'status', label: 'Status' },
    ]
  }, [topicId])

  const registros = resultado?.registros || []

  const filtrados = useMemo(() => {
    let list = registros
    if (busca.trim()) {
      const q = busca.trim().toLowerCase()
      list = list.filter((r) =>
        [r.material, r.materialDescricao, r.centro, r.deposito, r.lote]
          .concat(isPendencia(r) ? [r.ordem, r.erroSapCodigo, r.mensagem, r.status] : [r.forno])
          .some((v) => (v || '').toString().toLowerCase().includes(q)),
      )
    }
    const dir = sortDir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      const va = (a as any)[sortKey]
      const vb = (b as any)[sortKey]
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
      return String(va || '').localeCompare(String(vb || ''), 'pt-BR') * dir
    })
  }, [registros, busca, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE))
  const visiveis = filtrados.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleExport = useCallback(() => {
    try {
      const header = colunas.map((c) => c.label).join(';')
      const linhas = filtrados.map((r) =>
        colunas
          .map((c) => {
            const v = (r as any)[c.key]
            if (c.key === 'quantidade') return formatNumeroPtBr(Number(v) || 0, 3)
            if (c.key === 'tempoAberto') return formatTempoAberto(Number(v) || 0)
            if (c.key === 'atualizadoEm') return formatDateTimePtBr(v)
            return String(v ?? '')
          })
          .join(';'),
      )
      const csv = '\uFEFF' + [header, ...linhas].join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pendencias-${topicId.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast({ title: 'Não foi possível exportar o painel.', variant: 'destructive' })
    }
  }, [filtrados, colunas, topicId, toast])

  const headerLabel = (key: string) => colunas.find((c) => c.key === key)?.label || key

  return (
    <div
      id={`painel-${topicId}`}
      role="region"
      aria-label={`Painel ${TOPIC_LABELS[topicId]}`}
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <h4 className="text-sm font-semibold text-slate-800">{TOPIC_LABELS[topicId]}</h4>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar no painel..."
              aria-label={`Pesquisar em ${TOPIC_LABELS[topicId]}`}
              className="h-8 w-48 pl-7 text-xs"
            />
          </div>
          <Select
            value={`${sortKey}:${sortDir}`}
            onValueChange={(v) => {
              const [k, d] = v.split(':')
              setSortKey(k)
              setSortDir(d as 'asc' | 'desc')
            }}
          >
            <SelectTrigger aria-label="Ordenar" className="h-8 w-44 text-xs">
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              {colunas.map((c) => (
                <SelectItem key={c.key} value={`${c.key}:asc`}>
                  {c.label} (A–Z)
                </SelectItem>
              ))}
              {colunas.map((c) => (
                <SelectItem key={`${c.key}-d`} value={`${c.key}:desc`}>
                  {c.label} (Z–A)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Exportar
          </Button>
          <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={onAnalisarIa}>
            <Sparkles className="h-3.5 w-3.5 text-[#1e5aa8]" aria-hidden="true" /> Analisar com IA
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={onFechar}
            aria-label={`Fechar painel ${TOPIC_LABELS[topicId]}`}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Fechar
          </Button>
        </div>
      </div>

      <div className="px-3 py-2">
        {atualizando && !resultado ? (
          <p className="text-xs text-slate-500">Atualizando dados do fechamento...</p>
        ) : !resultado ? null : resultado.status === 'SEM_DADOS' ? (
          <div
            role="status"
            className="flex flex-col items-start gap-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
          >
            <span className="font-semibold">
              {resultado.erro
                ? `Não foi possível consultar ${TOPIC_LABELS[topicId]} no SAP. Última atualização válida: ${
                    resultado.ultimaAtualizacaoValida
                      ? formatDateTimePtBr(resultado.ultimaAtualizacaoValida)
                      : 'nunca'
                  }.`
                : 'Parâmetro de tolerância não configurado'}
            </span>
            <span className="text-amber-700">
              Falha de integração nunca é exibida como “0 pendências”.
            </span>
          </div>
        ) : filtrados.length === 0 ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-800"
          >
            <CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" />
            Nenhuma pendência {TOPIC_LABELS[topicId]} encontrada para os filtros selecionados.
          </div>
        ) : (
          <>
            <p className="mb-2 text-xs text-slate-600">
              {filtrados.length} {filtrados.length === 1 ? 'registro' : 'registros'}
              {busca ? ' (filtrados)' : ''}
            </p>
            <div className="max-h-80 overflow-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[720px] border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50">
                  <tr>
                    {colunas.map((c) => (
                      <th
                        key={c.key}
                        scope="col"
                        className="border-b border-slate-200 px-2 py-1.5 text-left font-semibold text-slate-700"
                      >
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visiveis.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      {colunas.map((c) => (
                        <td
                          key={c.key}
                          className="border-b border-slate-100 px-2 py-1.5 text-slate-700"
                        >
                          {renderCelula(c.key, r)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Página {page} de {totalPages}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function renderCelula(key: string, r: TopicRegistro): React.ReactNode {
  switch (key) {
    case 'quantidade':
      return formatNumeroPtBr(Number((r as any).quantidade) || 0, 3)
    case 'tempoAberto':
      return formatTempoAberto(Number((r as any).tempoAbertoHoras) || 0)
    case 'atualizadoEm':
      return formatDateTimePtBr((r as any).atualizadoEm)
    case 'erroSapCodigo': {
      const v = (r as any).erroSapCodigo
      return v ? <Badge variant="outline">{v}</Badge> : '—'
    }
    default:
      return String((r as any)[key] ?? '') || '—'
  }
}

export default ChecklistPendenciasCriticasBloco
