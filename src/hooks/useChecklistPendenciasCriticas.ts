/**
 * Hook de integração dos 4 tópicos de "Pendências críticas do fechamento"
 * (COGI, CO1P, Saldos Residuais, Saldos Forno) na página do Check-list Fechamento.
 *
 * - Carrega os 4 tópicos em paralelo com os filtros correntes da tela;
 * - Uma falha de integração NUNCA vira "0 pendências": fica com status SEM_DADOS
 *   e mensagem específica por tópico;
 * - Sincroniza alertas na central (pcp_alerts, com dedup) e registra auditoria;
 * - Expõe motivos de bloqueio (condições impeditivas) para o cartão
 *   "Fechamento bloqueado por pendências críticas".
 *
 * O cálculo dos dados vem exclusivamente de checklist-critical-pendencies-service.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertaCritico,
  ChecklistFiltrosTopicos,
  CriticalTopicId,
  MotivoBloqueio,
  TopicResultado,
  getThresholds,
  loadTopic,
  logAuditoria,
  montarAlertas,
  montarBloqueio,
  sincronizarAlertasCentral,
} from '@/services/checklist-critical-pendencies-service'

const TOPIC_IDS: CriticalTopicId[] = ['COGI', 'CO1P', 'SALDOS_RESIDUAIS', 'SALDOS_FORNO']

function resultadoFalha(topicId: CriticalTopicId, mensagem: string): TopicResultado {
  return {
    topicId,
    registros: [],
    count: 0,
    status: 'SEM_DADOS',
    atualizadoEm: new Date().toISOString(),
    ultimaAtualizacaoValida: null,
    erro: mensagem || 'Falha de integração',
    parametroAusente: false,
    criticalidadeMaxima: null,
  }
}

export interface UseChecklistPendenciasCriticasReturn {
  resultados: Partial<Record<CriticalTopicId, TopicResultado>>
  loading: boolean
  atualizando: boolean
  expanded: Record<CriticalTopicId, boolean>
  alertas: AlertaCritico[]
  motivosBloqueio: MotivoBloqueio[]
  toggle: (topicId: CriticalTopicId) => void
  abrirPainel: (topicId: CriticalTopicId) => void
  recarregarTudo: () => Promise<void>
}

export function useChecklistPendenciasCriticas(
  filtros: ChecklistFiltrosTopicos,
): UseChecklistPendenciasCriticasReturn {
  const [resultados, setResultados] = useState<Partial<Record<CriticalTopicId, TopicResultado>>>({})
  const [loading, setLoading] = useState(true)
  const [atualizando, setAtualizando] = useState(false)
  const [expanded, setExpanded] = useState<Record<CriticalTopicId, boolean>>({
    COGI: false,
    CO1P: false,
    SALDOS_RESIDUAIS: false,
    SALDOS_FORNO: false,
  })
  const [alertas, setAlertas] = useState<AlertaCritico[]>([])
  const [motivosBloqueio, setMotivosBloqueio] = useState<MotivoBloqueio[]>([])

  const filtrosRef = useRef(filtros)
  filtrosRef.current = filtros
  const reqIdRef = useRef(0)

  const carregar = useCallback(async () => {
    const reqId = ++reqIdRef.current
    setAtualizando(true)
    try {
      const f = filtrosRef.current
      // 4 tópicos em paralelo; falha de um não derruba os demais
      const res = await Promise.all(
        TOPIC_IDS.map((id) =>
          loadTopic(id, f).catch((err: any) =>
            resultadoFalha(id, err?.message || 'Falha de integração'),
          ),
        ),
      )
      if (reqId !== reqIdRef.current) return // resposta obsoleta (filtros mudaram de novo)

      const map: Partial<Record<CriticalTopicId, TopicResultado>> = {}
      res.forEach((r) => {
        map[r.topicId] = r
      })
      setResultados(map)
      setMotivosBloqueio(montarBloqueio(res))

      const thresholds = await getThresholds()
      const novosAlertas = montarAlertas(res, thresholds)
      setAlertas(novosAlertas)

      // Integrações laterais nunca bloqueiam a renderização da tela
      void sincronizarAlertasCentral(novosAlertas)
      void logAuditoria('ATUALIZACAO_TOPICOS_FECHAMENTO', {
        topicos: res.map((r) => ({
          topico: r.topicId,
          registros: r.count,
          status: r.status,
          erro: r.erro,
        })),
      })
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false)
        setAtualizando(false)
      }
    }
  }, [])

  const filtrosKey = JSON.stringify(filtros)
  useEffect(() => {
    void carregar()
  }, [filtrosKey, carregar])

  const toggle = useCallback((topicId: CriticalTopicId) => {
    setExpanded((prev) => ({ ...prev, [topicId]: !prev[topicId] }))
  }, [])

  const abrirPainel = useCallback((topicId: CriticalTopicId) => {
    setExpanded((prev) => ({ ...prev, [topicId]: true }))
  }, [])

  const recarregarTudo = useCallback(async () => {
    await carregar()
  }, [carregar])

  return {
    resultados,
    loading,
    atualizando,
    expanded,
    alertas,
    motivosBloqueio,
    toggle,
    abrirPainel,
    recarregarTudo,
  }
}

export default useChecklistPendenciasCriticas
