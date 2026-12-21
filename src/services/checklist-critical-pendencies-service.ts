/**
 * Service dos 4 tópicos de "Pendências críticas do fechamento" (Check-list Fechamento)
 *
 * Fontes (nenhuma simulada):
 * - COGI: collection sap_cogi_pendencies (erros de movimentos automáticos de mercadoria)
 * - CO1P: collection sap_co1p_pendencies (confirmações/processos pendentes)
 * - Saldos Residuais: MESMA fonte do tópico "Saldos Residuais" do Controle de Produção
 *   (inventory_items via StockDataSourceService) + MESMOS parâmetros (pcp_residual_balance_parameters)
 * - Saldos Forno: fonte oficial de saldo de forno do PCP/MES (mp_dimensional_inventory,
 *   sap_block_status = '05_FORNO')
 *
 * Alertas: Central de alertas do HUB (pcp_alerts) com deduplicação — atualiza o alerta
 * existente se o mesmo problema persistir; novo alerta só para nova ocorrência.
 * Auditoria: pcp_audit_logs (nunca apaga histórico).
 * Parâmetros de tolerância: sap_pendencies_config (config_key CHECKLIST_FECHAMENTO_THRESHOLDS).
 * Sem parametrização => "Parâmetro de tolerância não configurado" — NUNCA inventar valores.
 */

import { pb } from '../lib/pocketbase/client'

export type CriticalTopicId = 'COGI' | 'CO1P' | 'SALDOS_RESIDUAIS' | 'SALDOS_FORNO'

export type CriticalTopicStatus = 'OK' | 'ATENCAO' | 'CRITICO' | 'SEM_DADOS'

export type CriticalidadeNivel = 'ATENCAO' | 'ALTO' | 'CRITICO'

export interface ChecklistFiltrosTopicos {
  empresa: string
  linha: string
  centro: string
  ano: string
  mes: string
  dataInicio: string
  dataFim: string
}

export interface PendenciaCriticaRegistro {
  id: string
  empresa: string
  centro: string
  linha: string
  ordem: string
  operacao: string
  processo: string
  confirmacao: string
  material: string
  materialDescricao: string
  lote: string
  tipoMovimento: string
  quantidade: number
  unidade: string
  deposito: string
  dataHora: string
  mensagem: string
  erroSapCodigo: string
  statusSap: string
  tempoAbertoHoras: number
  responsavel: string
  status: string
  criticalidade: string
  bloqueiaFechamento: boolean
}

export interface SaldoRegistro {
  id: string
  empresa: string
  centro: string
  deposito: string
  material: string
  materialDescricao: string
  lote: string
  forno: string
  quantidade: number
  unidade: string
  status: string
  atualizadoEm: string
}

export type TopicRegistro = PendenciaCriticaRegistro | SaldoRegistro

export interface TopicResultado {
  topicId: CriticalTopicId
  registros: TopicRegistro[]
  count: number
  status: CriticalTopicStatus
  atualizadoEm: string
  ultimaAtualizacaoValida: string | null
  erro: string | null
  parametroAusente: boolean
  criticalidadeMaxima: CriticalidadeNivel | null
}

export interface CriticalTopicsThresholds {
  saldosResiduaisAlto: number
  saldosResiduaisCritico: number
  saldosFornoAlto: number
  saldosFornoCritico: number
}

const PENDENTE_STATUSES_FECHADOS = ['Encerrada', 'Corrigida']

export function isPendente(status: string): boolean {
  return !PENDENTE_STATUSES_FECHADOS.includes(status || '')
}

// ---------- Formatação pt-BR ----------

export function formatDateTimePtBr(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${dd}/${mm}/${yyyy} às ${hh}:${mi}`
}

export function formatDatePtBr(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

export function formatNumeroPtBr(value: number, decimais = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  })
}

export function formatTempoAberto(horas: number): string {
  if (!horas || horas <= 0) return '—'
  const dias = Math.floor(horas / 24)
  const h = Math.round(horas % 24)
  if (dias > 0) return `${dias} d ${h} h`
  return `${h} h`
}

// ---------- Filtros da tela principal (Empresa → Linha → Centro → Ano → Mês → Datas) ----------

function datePtBrToIsoLocal(value: string): string {
  if (!value) return ''
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (m) return `${m[3]}-${m[2]}-${m[1]}`
  return value
}

export function registroPassaNosFiltros(
  dataHora: string | undefined,
  competenciaAnoMes: { ano: string; mes: string } | null,
  filtros: ChecklistFiltrosTopicos,
): boolean {
  if (filtros.ano && filtros.ano !== 'TODOS' && competenciaAnoMes) {
    if (competenciaAnoMes.ano !== filtros.ano) return false
  }
  if (filtros.mes && filtros.mes !== 'TODOS' && competenciaAnoMes) {
    if (competenciaAnoMes.mes !== filtros.mes) return false
  }
  const isoInicio = filtros.dataInicio ? datePtBrToIsoLocal(filtros.dataInicio) : ''
  const isoFim = filtros.dataFim ? datePtBrToIsoLocal(filtros.dataFim) : ''
  if (dataHora) {
    const ymd = dataHora.split('T')[0].split(' ')[0]
    if (isoInicio && ymd && ymd < isoInicio) return false
    if (isoFim && ymd && ymd > isoFim) return false
  }
  return true
}

// ---------- Parâmetros de tolerância (configuráveis, nunca hardcode) ----------

export async function getThresholds(): Promise<CriticalTopicsThresholds | null> {
  try {
    const rec = await pb
      .collection('sap_pendencies_config')
      .getFirstListItem("config_key = 'CHECKLIST_FECHAMENTO_THRESHOLDS'", { requestKey: null })
    const t = rec?.thresholds || {}
    return {
      saldosResiduaisAlto: Number(t.saldosResiduaisAlto ?? NaN),
      saldosResiduaisCritico: Number(t.saldosResiduaisCritico ?? NaN),
      saldosFornoAlto: Number(t.saldosFornoAlto ?? NaN),
      saldosFornoCritico: Number(t.saldosFornoCritico ?? NaN),
    }
  } catch {
    return null
  }
}

// ---------- COGI ----------

export async function loadCogi(filtros: ChecklistFiltrosTopicos): Promise<TopicResultado> {
  const nowIso = new Date().toISOString()
  try {
    const records = await pb.collection('sap_cogi_pendencies').getFullList({
      filter: "treatment_status != 'Encerrada' && treatment_status != 'Corrigida'",
      sort: '-idade_horas',
      requestKey: null,
    })
    const registros: PendenciaCriticaRegistro[] = records
      .map((r: any) => ({
        id: r.id,
        empresa: r.empresa_code || '',
        centro: r.centro_code || '',
        linha: r.linha_code || '',
        ordem: r.op_number || '',
        operacao: '',
        processo: '',
        confirmacao: '',
        material: r.material_code || '',
        materialDescricao: r.material_description || '',
        lote: r.lote || '',
        tipoMovimento: r.tipo_movimento || '',
        quantidade: Number(r.quantidade) || 0,
        unidade: r.unidade_medida || '',
        deposito: r.deposito || '',
        dataHora: r.data_erro || r.data_criacao || r.created || '',
        mensagem: r.sap_message || '',
        erroSapCodigo: r.sap_msg_code || '',
        statusSap: r.sap_status || '',
        tempoAbertoHoras: Number(r.idade_horas) || 0,
        responsavel: r.responsavel_tratamento_nome || '',
        status: r.treatment_status || '',
        criticalidade: r.criticality || '',
        bloqueiaFechamento: !!r.bloqueia_fechamento,
      }))
      .filter((r) => {
        if (filtros.empresa !== 'TODAS' && r.empresa && r.empresa !== filtros.empresa) return false
        if (filtros.linha !== 'TODAS' && r.linha && r.linha !== filtros.linha) return false
        if (filtros.centro !== 'TODOS' && r.centro && r.centro !== filtros.centro) return false
        const d = r.dataHora ? new Date(r.dataHora) : null
        return registroPassaNosFiltros(
          r.dataHora,
          d && !Number.isNaN(d.getTime())
            ? { ano: String(d.getFullYear()), mes: String(d.getMonth() + 1).padStart(2, '0') }
            : null,
          filtros,
        )
      })
    return {
      topicId: 'COGI',
      registros,
      count: registros.length,
      status: registros.length > 0 ? 'CRITICO' : 'OK',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: nowIso,
      erro: null,
      parametroAusente: false,
      criticalidadeMaxima: registros.length > 0 ? 'CRITICO' : null,
    }
  } catch (err: any) {
    return {
      topicId: 'COGI',
      registros: [],
      count: 0,
      status: 'SEM_DADOS',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: null,
      erro: err?.message || 'Falha de integração',
      parametroAusente: false,
      criticalidadeMaxima: null,
    }
  }
}

// ---------- CO1P ----------

export async function loadCo1p(filtros: ChecklistFiltrosTopicos): Promise<TopicResultado> {
  const nowIso = new Date().toISOString()
  try {
    const records = await pb.collection('sap_co1p_pendencies').getFullList({
      filter: "treatment_status != 'Encerrada' && treatment_status != 'Corrigida'",
      sort: '-idade_horas',
      requestKey: null,
    })
    const registros: PendenciaCriticaRegistro[] = records
      .map((r: any) => ({
        id: r.id,
        empresa: r.empresa_code || '',
        centro: r.centro_code || '',
        linha: r.linha_code || '',
        ordem: r.op_number || '',
        operacao: r.operacao || '',
        processo: r.processo_confirmacao || '',
        confirmacao: r.confirmation_number || '',
        material: r.material_code || '',
        materialDescricao: r.material_description || '',
        lote: '',
        tipoMovimento: '',
        quantidade: 0,
        unidade: '',
        deposito: '',
        dataHora: r.data_hora_confirmacao || r.data_hora_geracao_pendencia || r.created || '',
        mensagem: r.sap_message || '',
        erroSapCodigo: r.sap_msg_code || '',
        statusSap: r.sap_status || '',
        tempoAbertoHoras: Number(r.idade_horas) || 0,
        responsavel: r.responsavel_tratamento_nome || '',
        status: r.treatment_status || '',
        criticalidade: r.criticality || '',
        bloqueiaFechamento: !!r.bloqueia_fechamento,
      }))
      .filter((r) => {
        if (filtros.empresa !== 'TODAS' && r.empresa && r.empresa !== filtros.empresa) return false
        if (filtros.linha !== 'TODAS' && r.linha && r.linha !== filtros.linha) return false
        if (filtros.centro !== 'TODOS' && r.centro && r.centro !== filtros.centro) return false
        const d = r.dataHora ? new Date(r.dataHora) : null
        return registroPassaNosFiltros(
          r.dataHora,
          d && !Number.isNaN(d.getTime())
            ? { ano: String(d.getFullYear()), mes: String(d.getMonth() + 1).padStart(2, '0') }
            : null,
          filtros,
        )
      })
    return {
      topicId: 'CO1P',
      registros,
      count: registros.length,
      status: registros.length > 0 ? 'CRITICO' : 'OK',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: nowIso,
      erro: null,
      parametroAusente: false,
      criticalidadeMaxima: registros.length > 0 ? 'CRITICO' : null,
    }
  } catch (err: any) {
    return {
      topicId: 'CO1P',
      registros: [],
      count: 0,
      status: 'SEM_DADOS',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: null,
      erro: err?.message || 'Falha de integração',
      parametroAusente: false,
      criticalidadeMaxima: null,
    }
  }
}

// ---------- Saldos Residuais (mesma fonte e regra do módulo Saldos Residuais) ----------

export async function loadSaldosResiduais(
  filtros: ChecklistFiltrosTopicos,
): Promise<TopicResultado> {
  const nowIso = new Date().toISOString()
  try {
    // Mesma fonte de parâmetros do módulo Saldos Residuais (Controle de Produção)
    let parametros: any[] = []
    try {
      parametros = await pb.collection('pcp_residual_balance_parameters').getFullList({
        filter: 'ativo = true && excluido_logico = false',
        sort: '-created',
        requestKey: null,
      })
    } catch {
      parametros = []
    }

    const records = await pb.collection('inventory_items').getFullList({
      filter: 'qty_total > 0',
      sort: '-updated',
      requestKey: null,
    })

    const registroBase = (r: any): SaldoRegistro => ({
      id: r.id,
      empresa: r.plant_code || '',
      centro: r.consumer_line_code || r.producer_line_code || r.plant_code || '',
      deposito: r.storage_location || '',
      material: r.material_code || '',
      materialDescricao: r.material_description || '',
      lote: r.batch_number || '',
      forno: '',
      quantidade: Number(r.qty_total) || 0,
      unidade: r.unit || 't',
      status: r.divergence_status || 'OK',
      atualizadoEm: r.updated || '',
    })

    if (parametros.length === 0) {
      return {
        topicId: 'SALDOS_RESIDUAIS',
        registros: [],
        count: 0,
        status: 'SEM_DADOS',
        atualizadoEm: nowIso,
        ultimaAtualizacaoValida: nowIso,
        erro: null,
        parametroAusente: true,
        criticalidadeMaxima: null,
      }
    }

    const paramPorDeposito = new Map<string, any>()
    parametros.forEach((p) => paramPorDeposito.set(p.deposito, p))

    const fora: SaldoRegistro[] = []
    records.forEach((raw: any) => {
      const r = registroBase(raw)
      if (filtros.empresa !== 'TODAS' && r.empresa && r.empresa !== filtros.empresa) return
      if (filtros.centro !== 'TODOS' && r.centro && r.centro !== filtros.centro) return
      const param = paramPorDeposito.get(r.deposito)
      if (!param) return
      const q = r.quantidade
      const min = param.quantidade_min != null ? Number(param.quantidade_min) : null
      const max = param.quantidade_max != null ? Number(param.quantidade_max) : null
      const alvo = param.quantidade != null ? Number(param.quantidade) : null
      let foraTolerancia = false
      if (min != null && max != null) foraTolerancia = q < min || q > max
      else if (alvo != null) foraTolerancia = q !== alvo
      if (foraTolerancia) fora.push(r)
    })

    return {
      topicId: 'SALDOS_RESIDUAIS',
      registros: fora,
      count: fora.length,
      status: fora.length > 0 ? 'ATENCAO' : 'OK',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: nowIso,
      erro: null,
      parametroAusente: false,
      criticalidadeMaxima: null,
    }
  } catch (err: any) {
    return {
      topicId: 'SALDOS_RESIDUAIS',
      registros: [],
      count: 0,
      status: 'SEM_DADOS',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: null,
      erro: err?.message || 'Falha de integração',
      parametroAusente: false,
      criticalidadeMaxima: null,
    }
  }
}

// ---------- Saldos Forno (fonte oficial de saldo de forno do PCP/MES) ----------

export async function loadSaldosForno(filtros: ChecklistFiltrosTopicos): Promise<TopicResultado> {
  const nowIso = new Date().toISOString()
  try {
    const records = await pb.collection('mp_dimensional_inventory').getFullList({
      filter: "sap_block_status = '05_FORNO'",
      sort: '-updated',
      requestKey: null,
    })
    const registros: SaldoRegistro[] = records
      .map((r: any) => ({
        id: r.id,
        empresa: '',
        centro: r.center_code || '',
        deposito: r.storage_location || '',
        material: r.material_code || '',
        materialDescricao: r.material_description || '',
        lote: r.batch_number || '',
        forno: r.center_code || '',
        quantidade: (Number(r.weight_kg) || 0) / 1000,
        unidade: 't',
        status: r.reservation_status || '',
        atualizadoEm: r.updated || '',
      }))
      .filter((r) => {
        if (filtros.centro !== 'TODOS' && r.centro && r.centro !== filtros.centro) return false
        const d = r.atualizadoEm ? new Date(r.atualizadoEm) : null
        return registroPassaNosFiltros(
          r.atualizadoEm,
          d && !Number.isNaN(d.getTime())
            ? { ano: String(d.getFullYear()), mes: String(d.getMonth() + 1).padStart(2, '0') }
            : null,
          filtros,
        )
      })
    return {
      topicId: 'SALDOS_FORNO',
      registros,
      count: registros.length,
      status: registros.length > 0 ? 'ATENCAO' : 'OK',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: nowIso,
      erro: null,
      parametroAusente: false,
      criticalidadeMaxima: null,
    }
  } catch (err: any) {
    return {
      topicId: 'SALDOS_FORNO',
      registros: [],
      count: 0,
      status: 'SEM_DADOS',
      atualizadoEm: nowIso,
      ultimaAtualizacaoValida: null,
      erro: err?.message || 'Falha de integração',
      parametroAusente: false,
      criticalidadeMaxima: null,
    }
  }
}

export async function loadTopic(topicId: CriticalTopicId, filtros: ChecklistFiltrosTopicos) {
  switch (topicId) {
    case 'COGI':
      return loadCogi(filtros)
    case 'CO1P':
      return loadCo1p(filtros)
    case 'SALDOS_RESIDUAIS':
      return loadSaldosResiduais(filtros)
    case 'SALDOS_FORNO':
      return loadSaldosForno(filtros)
  }
}

export const TOPIC_LABELS: Record<CriticalTopicId, string> = {
  COGI: 'Pendências COGI',
  CO1P: 'Pendências CO1P',
  SALDOS_RESIDUAIS: 'Saldos Residuais',
  SALDOS_FORNO: 'Saldos Forno',
}

// ---------- Alertas (textos exatos do documento, com deduplicação) ----------

export interface AlertaCritico {
  topicId: CriticalTopicId
  chave: string
  criticalidade: CriticalidadeNivel
  quantidade: number
  centroAfetado: string
  ordemMaisAntiga: string
  parametroAusente: boolean
}

export function montarAlertas(
  resultados: TopicResultado[],
  thresholds: CriticalTopicsThresholds | null,
): AlertaCritico[] {
  const alertas: AlertaCritico[] = []
  for (const r of resultados) {
    if (r.status === 'SEM_DADOS') continue // falha nunca gera alerta de pendência
    if (r.topicId === 'COGI' && r.count > 0) {
      const maisAntiga = [...r.registros].sort(
        (a, b) => (b as any).tempoAbertoHoras - (a as any).tempoAbertoHoras,
      )[0]
      const centros = Array.from(new Set(r.registros.map((x: any) => x.centro).filter(Boolean)))
      alertas.push({
        topicId: 'COGI',
        chave: 'CHECKLIST_FECHAMENTO_COGI',
        criticalidade: 'CRITICO',
        quantidade: r.count,
        centroAfetado: centros.join(', '),
        ordemMaisAntiga: (maisAntiga as any)?.ordem || '',
        parametroAusente: false,
      })
    }
    if (r.topicId === 'CO1P' && r.count > 0) {
      const maisAntiga = [...r.registros].sort(
        (a, b) => (b as any).tempoAbertoHoras - (a as any).tempoAbertoHoras,
      )[0]
      const centros = Array.from(new Set(r.registros.map((x: any) => x.centro).filter(Boolean)))
      alertas.push({
        topicId: 'CO1P',
        chave: 'CHECKLIST_FECHAMENTO_CO1P',
        criticalidade: 'CRITICO',
        quantidade: r.count,
        centroAfetado: centros.join(', '),
        ordemMaisAntiga: (maisAntiga as any)?.ordem || '',
        parametroAusente: false,
      })
    }
    if (r.topicId === 'SALDOS_RESIDUAIS' && r.count > 0) {
      const alto = thresholds?.saldosResiduaisAlto
      const crit = thresholds?.saldosResiduaisCritico
      const criticalidade: CriticalidadeNivel =
        crit != null && !Number.isNaN(crit) && r.count >= crit
          ? 'CRITICO'
          : alto != null && !Number.isNaN(alto) && r.count >= alto
            ? 'ALTO'
            : 'ATENCAO'
      alertas.push({
        topicId: 'SALDOS_RESIDUAIS',
        chave: 'CHECKLIST_FECHAMENTO_SALDOS_RESIDUAIS',
        criticalidade,
        quantidade: r.count,
        centroAfetado: '',
        ordemMaisAntiga: '',
        parametroAusente: false,
      })
    }
    if (r.topicId === 'SALDOS_FORNO' && r.count > 0) {
      const alto = thresholds?.saldosFornoAlto
      const crit = thresholds?.saldosFornoCritico
      const criticalidade: CriticalidadeNivel =
        crit != null && !Number.isNaN(crit) && r.count >= crit
          ? 'CRITICO'
          : alto != null && !Number.isNaN(alto) && r.count >= alto
            ? 'ALTO'
            : 'ATENCAO'
      alertas.push({
        topicId: 'SALDOS_FORNO',
        chave: 'CHECKLIST_FECHAMENTO_SALDOS_FORNO',
        criticalidade,
        quantidade: r.count,
        centroAfetado: '',
        ordemMaisAntiga: '',
        parametroAusente: false,
      })
    }
  }
  return alertas
}

export function textoAlerta(a: AlertaCritico): string {
  switch (a.topicId) {
    case 'COGI':
      return `ALERTA — Existem ${a.quantidade} pendências COGI que precisam ser regularizadas antes do fechamento.`
    case 'CO1P':
      return `ALERTA — Existem ${a.quantidade} pendências CO1P que precisam ser regularizadas antes do fechamento.`
    case 'SALDOS_RESIDUAIS':
      return 'ALERTA — Existem saldos residuais fora do parâmetro de tolerância no fechamento.'
    case 'SALDOS_FORNO':
      return 'ALERTA — Existem saldos de forno fora do parâmetro de tolerância no fechamento.'
  }
}

export function detalheAlerta(a: AlertaCritico): string {
  const partes: string[] = []
  if (a.centroAfetado) partes.push(`Centro(s) afetado(s): ${a.centroAfetado}`)
  if (a.ordemMaisAntiga) partes.push(`Ordem mais antiga em aberto: ${a.ordemMaisAntiga}`)
  return partes.join('. ')
}

/** Sincroniza alertas na Central de alertas do HUB (pcp_alerts) com deduplicação. */
export async function sincronizarAlertasCentral(alertas: AlertaCritico[]): Promise<void> {
  try {
    const existentes = await pb.collection('pcp_alerts').getFullList({
      filter: "category ~ 'CHECKLIST_FECHAMENTO'",
      requestKey: null,
    })
    for (const a of alertas) {
      const texto = textoAlerta(a)
      const detalhe = detalheAlerta(a)
      const msg = detalhe ? `${texto} ${detalhe}` : texto
      const existente = existentes.find((x: any) => x.title === a.chave)
      const severity =
        a.criticalidade === 'CRITICO' ? 'critical' : a.criticalidade === 'ALTO' ? 'warning' : 'info'
      if (existente) {
        // Mesmo problema persistindo: atualiza o alerta existente (deduplicação)
        if (existente.message !== msg || existente.severity !== severity) {
          await pb.collection('pcp_alerts').update(existente.id, {
            message: msg,
            severity,
            acknowledged: false,
          })
        }
      } else {
        // Nova ocorrência: novo alerta
        await pb.collection('pcp_alerts').create({
          title: a.chave,
          message: msg,
          severity,
          category: a.chave,
          acknowledged: false,
        })
      }
    }
  } catch (err) {
    console.warn('[CHECKLIST-PENDENCIAS] Falha ao sincronizar alertas na central:', err)
  }
}

// ---------- Auditoria (nunca apaga histórico) ----------

export async function logAuditoria(
  action: string,
  details: Record<string, unknown>,
): Promise<void> {
  try {
    const auth = (pb.authStore as any)?.model
    await pb.collection('pcp_audit_logs').create({
      event_type: 'SCHEDULE_ACTION',
      action,
      module: 'PCP Robotizado',
      screen: 'Check-list Fechamento',
      user_name: auth?.name || auth?.email || 'desconhecido',
      user_email: auth?.email || '',
      status: 'SUCCESS',
      details,
    })
  } catch (err) {
    console.warn('[CHECKLIST-PENDENCIAS] Falha ao registrar auditoria:', err)
  }
}

// ---------- Bloqueio do fechamento ----------

export interface MotivoBloqueio {
  topicId: CriticalTopicId
  quantidade: number
}

export function montarBloqueio(resultados: TopicResultado[]): MotivoBloqueio[] {
  const motivos: MotivoBloqueio[] = []
  for (const r of resultados) {
    if (r.status === 'SEM_DADOS') continue
    if ((r.topicId === 'COGI' || r.topicId === 'CO1P') && r.count > 0) {
      const impeditivas = (r.registros as PendenciaCriticaRegistro[]).filter(
        (x) => x.bloqueiaFechamento,
      )
      if (impeditivas.length > 0) {
        motivos.push({ topicId: r.topicId, quantidade: impeditivas.length })
      }
    }
    if (r.topicId === 'SALDOS_RESIDUAIS' && r.count > 0) {
      motivos.push({ topicId: r.topicId, quantidade: r.count })
    }
    if (r.topicId === 'SALDOS_FORNO' && r.count > 0) {
      motivos.push({ topicId: r.topicId, quantidade: r.count })
    }
  }
  return motivos
}
