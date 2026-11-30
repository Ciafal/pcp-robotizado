import { pb } from '../lib/pocketbase/client'
import {
  StockHistorySnapshotRecord,
  StockHistoryParamRecord,
  StockHistoryFilterState,
  MatrizLinhaHierarquia,
  StockHistoryKPIs,
  ComparativoDuasDatasResult,
  SituacoesValores,
  SavedQueryRecord,
} from '../types/pcp-stock-history'
import {
  HIERARQUIA_ANO_2026_DEFINICAO,
  createEmptySituacoes,
} from '../lib/stock-history-hierarchy-seed'

export const STOCK_HISTORY_COLLECTIONS = {
  snapshots: 'pcp_stock_history_snapshots',
  params: 'pcp_stock_history_params',
  savedQueries: 'pcp_stock_history_saved_queries',
  auditLogs: 'pcp_audit_logs',
}

/**
 * Busca parâmetros cadastrados para montar a hierarquia da matriz dinamicamente.
 */
export async function getStockHistoryParameters(): Promise<StockHistoryParamRecord[]> {
  try {
    const records = await pb
      .collection(STOCK_HISTORY_COLLECTIONS.params)
      .getFullList<StockHistoryParamRecord>({
        sort: 'ordem,nome',
        filter: 'ativo = true',
      })
    return records
  } catch (err) {
    console.warn(
      '[PCP StockHistory] Falha ao carregar parâmetros do banco, usando seed nativo:',
      err,
    )
    return []
  }
}

/**
 * Salva ou atualiza um parâmetro de configuração com validação de conflito
 */
export async function saveStockHistoryParameter(
  param: Partial<StockHistoryParamRecord>,
): Promise<{ success: boolean; error?: string; record?: StockHistoryParamRecord }> {
  try {
    // Validação de conflito: mesmo estoque/código em mais de um grupo
    if (param.codigo && param.tipo_parametro === 'CLASSIFICACAO') {
      const existing = await pb.collection(STOCK_HISTORY_COLLECTIONS.params).getList(1, 10, {
        filter: `codigo = '${param.codigo.replace(/'/g, "\\'")}' && id != '${param.id || ''}'`,
      })
      if (existing.items.length > 0) {
        return {
          success: false,
          error: `Conflito de parametrização: Já existe uma classificação cadastrada com o código "${param.codigo}". Regras sobrepostas não são permitidas.`,
        }
      }
    }

    let saved: StockHistoryParamRecord
    if (param.id) {
      saved = await pb
        .collection(STOCK_HISTORY_COLLECTIONS.params)
        .update<StockHistoryParamRecord>(param.id, param)
    } else {
      saved = await pb
        .collection(STOCK_HISTORY_COLLECTIONS.params)
        .create<StockHistoryParamRecord>({
          ...param,
          ativo: param.ativo ?? true,
        })
    }

    // Auditoria
    await logStockHistoryAudit({
      action: param.id ? 'EDITAR_PARAMETRO' : 'CRIAR_PARAMETRO',
      details: { param_id: saved.id, codigo: saved.codigo, nome: saved.nome },
    })

    return { success: true, record: saved }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro ao salvar parâmetro.' }
  }
}

/**
 * Busca snapshots no backend de acordo com os filtros aplicados
 */
export async function fetchStockHistorySnapshots(
  filters: Partial<StockHistoryFilterState>,
): Promise<StockHistorySnapshotRecord[]> {
  try {
    const filterParts: string[] = []

    if (filters.data_inicial) {
      filterParts.push(`data_referencia >= '${filters.data_inicial}'`)
    }
    if (filters.data_final) {
      filterParts.push(`data_referencia <= '${filters.data_final}'`)
    }
    if (filters.datas_especificas && filters.datas_especificas.length > 0) {
      const datesOr = filters.datas_especificas.map((d) => `data_referencia = '${d}'`).join(' || ')
      filterParts.push(`(${datesOr})`)
    }
    if (filters.empresa && filters.empresa !== 'TODOS') {
      filterParts.push(`empresa = '${filters.empresa}'`)
    }
    if (filters.centro && filters.centro !== 'TODOS') {
      filterParts.push(`centro = '${filters.centro}'`)
    }
    if (filters.deposito && filters.deposito !== 'TODOS') {
      filterParts.push(`deposito = '${filters.deposito}'`)
    }
    if (filters.grupo_estoque && filters.grupo_estoque !== 'TODOS') {
      filterParts.push(`grupo_estoque = '${filters.grupo_estoque}'`)
    }
    if (filters.tipo_material && filters.tipo_material !== 'TODOS') {
      filterParts.push(`tipo_material = '${filters.tipo_material}'`)
    }
    if (filters.situacao_estoque && filters.situacao_estoque !== 'TODOS') {
      filterParts.push(`situacao_estoque = '${filters.situacao_estoque}'`)
    }

    const filterString = filterParts.join(' && ')

    const snapshots = await pb
      .collection(STOCK_HISTORY_COLLECTIONS.snapshots)
      .getFullList<StockHistorySnapshotRecord>({
        filter: filterString || undefined,
        sort: 'data_referencia,empresa,ordem,codigo_sap',
      })

    return snapshots
  } catch (err) {
    console.warn('[PCP StockHistory] Falha ao consultar snapshots no PocketBase:', err)
    return []
  }
}

/**
 * Monta as linhas da matriz hierárquica ANO 2026, com subtotais e Total Geral sem duplicidade.
 */
export function buildMatrizHierarquia(
  snapshots: StockHistorySnapshotRecord[],
  parametros: StockHistoryParamRecord[],
  datasOrdenadas: string[],
): {
  linhas: MatrizLinhaHierarquia[]
  datas: string[]
} {
  // 1. Determina a lista canônica de definições: prioriza parâmetros do banco, fallback para seed
  const paramsClassificacao = parametros.filter(
    (p) => p.tipo_parametro === 'CLASSIFICACAO' && p.ativo,
  )
  let definitions = HIERARQUIA_ANO_2026_DEFINICAO

  if (paramsClassificacao.length > 0) {
    definitions = paramsClassificacao.map((p) => ({
      id: p.id || p.codigo,
      grupo_estoque: p.grupo_pai || 'CIAFAL',
      subgrupo: p.terceiro || undefined,
      tipo_material: p.tipo_material || 'Outros',
      classificacao: p.nome,
      ordem: p.ordem || 999,
    }))
  }

  // 2. Determina datas únicas
  let datas = datasOrdenadas
  if (!datas || datas.length === 0) {
    const datesSet = new Set<string>()
    snapshots.forEach((s) => {
      if (s.data_referencia) datesSet.add(s.data_referencia)
    })
    datas = Array.from(datesSet).sort()
  }

  // Se ainda assim não houver datas (nenhum snapshot cadastrado), gera pelo menos a data mais recente
  if (datas.length === 0) {
    datas = [new Date().toISOString().slice(0, 10)]
  }

  // 3. Estrutura de agregação por linha de definição
  const mapaLinhas = new Map<string, MatrizLinhaHierarquia>()
  definitions.forEach((def) => {
    const valoresPorData: Record<string, SituacoesValores> = {}
    datas.forEach((d) => {
      valoresPorData[d] = createEmptySituacoes()
    })

    mapaLinhas.set(def.id, {
      id: def.id,
      grupo_estoque: def.grupo_estoque,
      subgrupo: def.subgrupo,
      tipo_material: def.tipo_material,
      classificacao: def.classificacao,
      ordem: def.ordem,
      valores_por_data: valoresPorData,
    })
  })

  // 4. Preenche valores a partir dos snapshots
  snapshots.forEach((snap) => {
    const dataRef = snap.data_referencia
    if (!dataRef || !datas.includes(dataRef)) return

    // Encontra melhor definição para o snapshot
    let matchId = ''
    const snapGrupo = (snap.grupo_estoque || '').trim().toUpperCase()
    const snapClass = (snap.classificacao || '').trim().toLowerCase()

    for (const def of definitions) {
      const defGrupo = def.grupo_estoque.trim().toUpperCase()
      const defClass = def.classificacao.trim().toLowerCase()

      if (
        snapGrupo === defGrupo &&
        (snapClass.includes(defClass) || defClass.includes(snapClass))
      ) {
        matchId = def.id
        break
      }
    }

    if (!matchId && definitions.length > 0) {
      // Fallback por grupo
      const grupoMatch = definitions.find((d) => d.grupo_estoque.toUpperCase() === snapGrupo)
      if (grupoMatch) matchId = grupoMatch.id
    }

    if (matchId && mapaLinhas.has(matchId)) {
      const linha = mapaLinhas.get(matchId)!
      const valData = linha.valores_por_data[dataRef]
      if (valData) {
        const tons = Number(snap.quantidade_toneladas || 0)
        const sit = snap.situacao_estoque
        if (sit && sit in valData) {
          ;(valData as any)[sit] += tons
        } else {
          valData.utilizacao_livre += tons
        }
        valData.somatorio += tons
      }
    }
  })

  // 5. Agrupa em seções e calcula Subtotais e Total Geral
  const linhasFinais: MatrizLinhaHierarquia[] = []
  const gruposOrdem = ['CIAFAL', 'CIAFAL / TERCEIROS', 'ARCELOR', 'VALLOUREC']

  // Estrutura para Total Geral
  const totalGeralValores: Record<string, SituacoesValores> = {}
  datas.forEach((d) => {
    totalGeralValores[d] = createEmptySituacoes()
  })

  gruposOrdem.forEach((grupo) => {
    const itensGrupo = Array.from(mapaLinhas.values())
      .filter((l) => l.grupo_estoque.toUpperCase() === grupo.toUpperCase())
      .sort((a, b) => a.ordem - b.ordem)

    if (itensGrupo.length === 0) return

    // Adiciona itens do grupo
    itensGrupo.forEach((it) => linhasFinais.push(it))

    // Subtotal do grupo
    const subtotalValores: Record<string, SituacoesValores> = {}
    datas.forEach((d) => {
      const sub = createEmptySituacoes()
      itensGrupo.forEach((it) => {
        const v = it.valores_por_data[d]
        if (v) {
          sub.somatorio += v.somatorio
          sub.utilizacao_livre += v.utilizacao_livre
          sub.segmento_estoque += v.segmento_estoque
          sub.transito_te += v.transito_te
          sub.controle_qualidade += v.controle_qualidade
          sub.restrito += v.restrito
          sub.bloqueado += v.bloqueado
          sub.devolucoes += v.devolucoes
        }
      })
      subtotalValores[d] = sub

      // Acumula no Total Geral
      totalGeralValores[d].somatorio += sub.somatorio
      totalGeralValores[d].utilizacao_livre += sub.utilizacao_livre
      totalGeralValores[d].segmento_estoque += sub.segmento_estoque
      totalGeralValores[d].transito_te += sub.transito_te
      totalGeralValores[d].controle_qualidade += sub.controle_qualidade
      totalGeralValores[d].restrito += sub.restrito
      totalGeralValores[d].bloqueado += sub.bloqueado
      totalGeralValores[d].devolucoes += sub.devolucoes
    })

    linhasFinais.push({
      id: `subtotal_${grupo.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      grupo_estoque: grupo,
      tipo_material: '—',
      classificacao: `Subtotal ${grupo}`,
      ordem: 9990,
      is_subtotal: true,
      valores_por_data: subtotalValores,
    })
  })

  // Linha final TOTAL GERAL (sem duplicidade)
  linhasFinais.push({
    id: 'total_geral',
    grupo_estoque: 'TOTAL GERAL',
    tipo_material: '—',
    classificacao: 'TOTAL GERAL',
    ordem: 99999,
    is_total_geral: true,
    valores_por_data: totalGeralValores,
  })

  return { linhas: linhasFinais, datas }
}

/**
 * Calcula os 10 KPIs do topo baseando-se na última data válida do período consultado.
 */
export function calculateStockHistoryKPIs(matriz: {
  linhas: MatrizLinhaHierarquia[]
  datas: string[]
}): StockHistoryKPIs {
  const { linhas, datas } = matriz

  if (datas.length === 0 || linhas.length === 0) {
    return {
      estoque_total: 0,
      estoque_ciafal: 0,
      estoque_terceiros: 0,
      estoque_arcelor: 0,
      estoque_vallourec: 0,
      estoque_livre: 0,
      estoque_bloqueado: 0,
      estoque_cq: 0,
      estoque_transito: 0,
      variacao_periodo: 0,
      variacao_periodo_pct: null,
      data_mais_recente: '',
    }
  }

  const dataRecente = datas[datas.length - 1]
  const dataAnterior = datas.length > 1 ? datas[datas.length - 2] : undefined

  const totalGeralLinha = linhas.find((l) => l.is_total_geral)
  const subCiafal = linhas.find((l) => l.is_subtotal && l.grupo_estoque.toUpperCase() === 'CIAFAL')
  const subTerceiros = linhas.find(
    (l) => l.is_subtotal && l.grupo_estoque.toUpperCase().includes('TERCEIROS'),
  )
  const subArcelor = linhas.find(
    (l) => l.is_subtotal && l.grupo_estoque.toUpperCase() === 'ARCELOR',
  )
  const subVallourec = linhas.find(
    (l) => l.is_subtotal && l.grupo_estoque.toUpperCase() === 'VALLOUREC',
  )

  const valoresRecentes = totalGeralLinha?.valores_por_data[dataRecente] || createEmptySituacoes()
  const valoresAnteriores = dataAnterior ? totalGeralLinha?.valores_por_data[dataAnterior] : null

  const estoqueTotal = valoresRecentes.somatorio
  const estoqueInicial = valoresAnteriores ? valoresAnteriores.somatorio : estoqueTotal
  const variacaoPeriodo = estoqueTotal - estoqueInicial

  let variacaoPeriodoPct: number | null = null
  if (valoresAnteriores) {
    if (estoqueInicial > 0) {
      variacaoPeriodoPct = ((estoqueTotal - estoqueInicial) / estoqueInicial) * 100
    } else {
      variacaoPeriodoPct = null // Não aplicável quando inicial = 0
    }
  }

  return {
    estoque_total: estoqueTotal,
    estoque_ciafal: subCiafal?.valores_por_data[dataRecente]?.somatorio || 0,
    estoque_terceiros: subTerceiros?.valores_por_data[dataRecente]?.somatorio || 0,
    estoque_arcelor: subArcelor?.valores_por_data[dataRecente]?.somatorio || 0,
    estoque_vallourec: subVallourec?.valores_por_data[dataRecente]?.somatorio || 0,
    estoque_livre: valoresRecentes.utilizacao_livre,
    estoque_bloqueado: valoresRecentes.bloqueado,
    estoque_cq: valoresRecentes.controle_qualidade,
    estoque_transito: valoresRecentes.transito_te,
    variacao_periodo: variacaoPeriodo,
    variacao_periodo_pct: variacaoPeriodoPct,
    data_mais_recente: dataRecente,
    data_anterior_comparada: dataAnterior,
  }
}

/**
 * Comparativo de 2 datas conforme especificação:
 * - Variação % ((final - inicial) / inicial * 100; se inicial = 0, "não aplicável")
 * - Diferencia zero de ausência de informação
 * - Setas de aumento/redução/estabilidade sem classificar aumento como positivo/negativo
 */
export function compareTwoDates(
  matriz: { linhas: MatrizLinhaHierarquia[]; datas: string[] },
  dataInicial: string,
  dataFinal: string,
): ComparativoDuasDatasResult {
  const totalLinha = matriz.linhas.find((l) => l.is_total_geral)

  const hasInicial = Boolean(totalLinha?.valores_por_data[dataInicial])
  const hasFinal = Boolean(totalLinha?.valores_por_data[dataFinal])

  const inicialTons = totalLinha?.valores_por_data[dataInicial]?.somatorio || 0
  const finalTons = totalLinha?.valores_por_data[dataFinal]?.somatorio || 0
  const variacaoAbsoluta = finalTons - inicialTons

  let variacaoPct: number | null = null
  if (hasInicial && inicialTons > 0) {
    variacaoPct = ((finalTons - inicialTons) / inicialTons) * 100
  }

  const estoqueMedio = (inicialTons + finalTons) / 2
  const maiorEstoque = Math.max(inicialTons, finalTons)
  const menorEstoque = Math.min(inicialTons, finalTons)

  let direcao: 'AUMENTO' | 'REDUCAO' | 'ESTABILIDADE' = 'ESTABILIDADE'
  if (variacaoAbsoluta > 0.001) direcao = 'AUMENTO'
  else if (variacaoAbsoluta < -0.001) direcao = 'REDUCAO'

  return {
    data_inicial: dataInicial,
    data_final: dataFinal,
    estoque_inicial_t: inicialTons,
    estoque_final_t: finalTons,
    variacao_absoluta_t: variacaoAbsoluta,
    variacao_percentual: variacaoPct,
    estoque_medio_t: estoqueMedio,
    maior_estoque_t: maiorEstoque,
    menor_estoque_t: menorEstoque,
    has_data_inicial: hasInicial,
    has_data_final: hasFinal,
    direcao_variacao: direcao,
  }
}

/**
 * Disparo do endpoint de atualização sob demanda do SAP
 */
export async function triggerSapStockCapture(options?: {
  data_referencia?: string
  empresa?: string
  centro?: string
}): Promise<{ success: boolean; mensagem: string; status_integracao?: string; error?: string }> {
  try {
    const res = await pb.send('/backend/v1/pcp/stock-history/capture-sap', {
      method: 'POST',
      body: options || {},
    })
    return res
  } catch (err: any) {
    return {
      success: false,
      mensagem: 'Falha ao solicitar atualização SAP.',
      error: err?.message || 'Erro de comunicação.',
    }
  }
}

/**
 * Disparo do endpoint corporativo de análise IA sobre os dados consultados
 */
export async function generateStockHistoryAiAnalysis(payload: {
  dados_tabela: MatrizLinhaHierarquia[]
  kpis: StockHistoryKPIs
  filtros: StockHistoryFilterState
  datas_referencia: string[]
  periodo_texto: string
}): Promise<{
  success: boolean
  analise_markdown?: string
  gerado_em?: string
  gerado_por?: string
  error?: string
}> {
  try {
    const res = await pb.send('/backend/v1/pcp/stock-history/ai-analysis', {
      method: 'POST',
      body: payload,
    })
    return res
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Falha na conexão com motor de IA.',
    }
  }
}

/**
 * Registro de log de auditoria no pcp_audit_logs
 */
export async function logStockHistoryAudit(entry: {
  action: string
  screen?: string
  details?: Record<string, any>
}): Promise<void> {
  try {
    const authUser = pb.authStore.record
    await pb.collection(STOCK_HISTORY_COLLECTIONS.auditLogs).create({
      user_id: authUser?.id || '',
      user_email: authUser?.email || '',
      user_name: authUser?.name || 'Usuário PCP',
      user_role: authUser?.role || 'PCP_PROGRAMMER',
      event_type: 'SCHEDULE_ACTION',
      action: entry.action,
      resource: 'PCP_STOCK_HISTORY',
      module: 'PCP_HISTORICO_ESTOQUE',
      screen: entry.screen || 'HISTORICO_ESTOQUE',
      outcome: 'SUCCESS',
      details: entry.details || {},
    })
  } catch (err) {
    // silencioso para não quebrar fluxo principal
  }
}

/**
 * Gerenciamento de Consultas Salvas
 */
export async function fetchSavedQueries(): Promise<SavedQueryRecord[]> {
  try {
    const records = await pb
      .collection(STOCK_HISTORY_COLLECTIONS.savedQueries)
      .getFullList<SavedQueryRecord>({
        sort: '-created',
      })
    return records
  } catch (err) {
    return []
  }
}

export async function saveSavedQuery(query: {
  nome: string
  descricao?: string
  filtros_json: StockHistoryFilterState
  visao: 'SINTETICA' | 'ANALITICA'
}): Promise<SavedQueryRecord | null> {
  try {
    const authUser = pb.authStore.record
    // A collection pcp_stock_history_saved_queries usa titulo/visao_padrao
    // (ver migration 1774000196), não nome/visao.
    const res = await pb.collection(STOCK_HISTORY_COLLECTIONS.savedQueries).create<any>({
      titulo: query.nome,
      descricao: query.descricao || '',
      visao_padrao: query.visao,
      filtros_json: query.filtros_json,
      user_id: authUser?.id || '',
      user_name: authUser?.name || '',
    })
    return {
      id: res?.id,
      nome: res?.titulo ?? query.nome,
      descricao: res?.descricao,
      filtros_json: query.filtros_json,
      visao: (res?.visao_padrao as 'SINTETICA' | 'ANALITICA') ?? query.visao,
    }
  } catch (err) {
    return null
  }
}
