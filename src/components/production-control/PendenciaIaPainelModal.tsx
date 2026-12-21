/**
 * Modal "Analisar com IA" de um painel do bloco "Pendências críticas do fechamento".
 *
 * Responde às questões específicas do tópico (quantas ocorrências, centro que
 * concentra, ordens/materiais recorrentes, erro mais frequente, pendência mais
 * antiga, padrões, prioridade, o que verificar), SEPARANDO sempre
 * "Fato identificado nos dados" de "Hipótese da IA".
 *
 * A IA é consultiva: NÃO executa lançamento, correção ou processamento no SAP.
 * Os fatos vêm exclusivamente dos registros reais do painel (TopicResultado);
 * as hipóteses são derivações declaradas como tal, nunca apresentadas como fato.
 */

import React, { useMemo } from 'react'
import { Sparkles } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  CriticalTopicId,
  PendenciaCriticaRegistro,
  SaldoRegistro,
  TopicRegistro,
  TopicResultado,
  TOPIC_LABELS,
  formatDateTimePtBr,
  formatNumeroPtBr,
  formatTempoAberto,
  logAuditoria,
} from '@/services/checklist-critical-pendencies-service'

interface Props {
  open: boolean
  onClose: () => void
  topicId: CriticalTopicId | null
  resultado?: TopicResultado
}

function isPendencia(r: TopicRegistro): r is PendenciaCriticaRegistro {
  return 'erroSapCodigo' in r
}

interface FatosPainel {
  total: number
  centros: string[]
  ordensRecorrentes: string[]
  materiaisRecorrentes: string[]
  erroMaisFrequente: string
  maisAntiga: string | null
  quantidadeTotal: number | null
}

function extrairFatos(topicId: CriticalTopicId, registros: TopicRegistro[]): FatosPainel {
  const centros = Array.from(new Set(registros.map((r) => r.centro).filter(Boolean)))
  const contagem = (valores: string[]) => {
    const m = new Map<string, number>()
    valores.filter(Boolean).forEach((v) => m.set(v, (m.get(v) || 0) + 1))
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1])
  }
  const ordens = contagem(registros.map((r) => (isPendencia(r) ? r.ordem : '')))
  const materiais = contagem(registros.map((r) => r.material))
  const erros = contagem(registros.map((r) => (isPendencia(r) ? r.erroSapCodigo : '')))
  const pend = registros.filter(isPendencia)
  const maisAntiga = [...pend].sort((a, b) => b.tempoAbertoHoras - a.tempoAbertoHoras)[0]
  const saldos = registros.filter((r): r is SaldoRegistro => !isPendencia(r))
  const quantidadeTotal =
    topicId === 'SALDOS_RESIDUAIS' || topicId === 'SALDOS_FORNO'
      ? saldos.reduce((acc, r) => acc + (Number(r.quantidade) || 0), 0)
      : null

  return {
    total: registros.length,
    centros,
    ordensRecorrentes: ordens.slice(0, 3).map(([o, n]) => `${o} (${n}×)`),
    materiaisRecorrentes: materiais.slice(0, 3).map(([m, n]) => `${m} (${n}×)`),
    erroMaisFrequente: erros[0] ? `${erros[0][0]} (${erros[0][1]}×)` : '',
    maisAntiga: maisAntiga
      ? `${maisAntiga.ordem || maisAntiga.material || maisAntiga.id} — ${formatTempoAberto(
          maisAntiga.tempoAbertoHoras,
        )} em aberto`
      : null,
    quantidadeTotal,
  }
}

function hipoteses(topicId: CriticalTopicId, f: FatosPainel): { titulo: string; texto: string }[] {
  switch (topicId) {
    case 'COGI':
      return [
        {
          titulo: 'Possível causa',
          texto:
            'Pendências COGI concentradas em um único erro/depósito costumam indicar cadastro de depósito ou de movimento mestre desatualizado, mais do que falha pontual de operação.',
        },
        {
          titulo: 'Prioridade sugerida',
          texto: f.maisAntiga
            ? `Tratar primeiro a ordem mais antiga em aberto (${f.maisAntiga}); pendências antigas tendem a contaminar o fechamento de competências seguintes.`
            : 'Tratar primeiro as pendências de maior tempo em aberto.',
        },
        {
          titulo: 'O que verificar',
          texto:
            'Conferir os depósitos com maior concentração de erros na MB52 e reprocessar os movimentos bloqueados na COGI.',
        },
      ]
    case 'CO1P':
      return [
        {
          titulo: 'Possível causa',
          texto:
            'Confirmações parciais pendentes normalmente indicam operações com confirmação automática falhando (falta de apontamento posterior ou de movimento de mercadoria vinculado).',
        },
        {
          titulo: 'Prioridade sugerida',
          texto: f.maisAntiga
            ? `Processar primeiro a confirmação mais antiga (${f.maisAntiga}).`
            : 'Processar primeiro as confirmações de maior tempo em aberto.',
        },
        {
          titulo: 'O que verificar',
          texto:
            'Verificar na CO1P se há confirmações duplicadas para a mesma operação antes de reprocessar em lote.',
        },
      ]
    case 'SALDOS_RESIDUAIS':
      return [
        {
          titulo: 'Possível causa',
          texto:
            'Saldos residuais fora da tolerância geralmente vêm de consumo parcial de lote ou de estorno de movimento que deixou resíduo no depósito.',
        },
        {
          titulo: 'Prioridade sugerida',
          texto:
            'Priorizar os depósitos com maior quantidade acumulada fora da tolerância; são os que mais distorcem o fechamento de estoque.',
        },
        {
          titulo: 'O que verificar',
          texto:
            'Comparar o saldo atual com o último inventário do depósito antes de ajustar o parâmetro de tolerância.',
        },
      ]
    case 'SALDOS_FORNO':
      return [
        {
          titulo: 'Possível causa',
          texto:
            'Saldo retido em forno (bloqueio 05_FORNO) fora da tolerância costuma indicar corrida não encerrada no MES ou divergência de peso entre apontamento e pesagem real.',
        },
        {
          titulo: 'Prioridade sugerida',
          texto: f.materiaisRecorrentes.length
            ? `Investigar primeiro os materiais recorrentes (${f.materiaisRecorrentes.join(', ')}).`
            : 'Investigar primeiro os fornos com maior peso retido.',
        },
        {
          titulo: 'O que verificar',
          texto:
            'Conferir no MES se a corrida do forno já foi encerrada e se a baixa do material foi efetivada.',
        },
      ]
  }
}

export const PendenciaIaPainelModal: React.FC<Props> = ({ open, onClose, topicId, resultado }) => {
  const registros = resultado?.registros || []
  const fatos = useMemo(() => extrairFatos(topicId || 'COGI', registros), [topicId, registros])

  if (!open || !topicId) return null

  const hip = hipoteses(topicId, fatos)
  const temFalha = resultado?.status === 'SEM_DADOS' && !!resultado.erro

  void logAuditoria('ANALISE_IA_PAINEL_TOPICOS', {
    topico: topicId,
    registros_analisados: fatos.total,
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-[#1e5aa8]" aria-hidden="true" />
            Análise IA — {TOPIC_LABELS[topicId]}
          </DialogTitle>
          <DialogDescription>
            A IA analisa, prioriza e recomenda. NÃO executa lançamento, correção ou processamento no
            SAP.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-2">
          {temFalha ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Não foi possível analisar {TOPIC_LABELS[topicId]}: os dados deste tópico estão
              indisponíveis neste momento (última atualização válida:{' '}
              {resultado?.ultimaAtualizacaoValida
                ? formatDateTimePtBr(resultado.ultimaAtualizacaoValida)
                : 'nunca'}
              ). Tente atualizar os tópicos antes de executar a análise.
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <section aria-label="Fatos identificados nos dados">
                <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Fato identificado nos dados
                </h4>
                <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
                  <li>
                    {fatos.total} {fatos.total === 1 ? 'ocorrência' : 'ocorrências'} listadas neste
                    painel com os filtros atuais.
                  </li>
                  {fatos.centros.length > 0 && (
                    <li>
                      Centro(s) que concentram as ocorrências: {fatos.centros.join(', ')}
                      {fatos.centros.length === 1 ? ' (concentração total)' : ''}
                    </li>
                  )}
                  {fatos.ordensRecorrentes.length > 0 && (
                    <li>Ordens recorrentes: {fatos.ordensRecorrentes.join(', ')}</li>
                  )}
                  {fatos.materiaisRecorrentes.length > 0 && (
                    <li>Materiais recorrentes: {fatos.materiaisRecorrentes.join(', ')}</li>
                  )}
                  {fatos.erroMaisFrequente && (
                    <li>Erro mais frequente: {fatos.erroMaisFrequente}</li>
                  )}
                  {fatos.maisAntiga && <li>Pendência mais antiga: {fatos.maisAntiga}</li>}
                  {fatos.quantidadeTotal != null && (
                    <li>
                      Quantidade total fora da tolerância:{' '}
                      {formatNumeroPtBr(fatos.quantidadeTotal, 3)} t
                    </li>
                  )}
                </ul>
              </section>

              <section aria-label="Hipóteses da IA">
                <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Hipótese da IA
                </h4>
                <div className="space-y-2">
                  {hip.map((h) => (
                    <div key={h.titulo} className="rounded-lg border border-slate-200 p-2.5">
                      <Badge variant="outline" className="mb-1 text-[10px]">
                        {h.titulo}
                      </Badge>
                      <p className="text-xs text-slate-700">{h.texto}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PendenciaIaPainelModal
