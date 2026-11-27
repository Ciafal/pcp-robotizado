/**
 * Tipos TypeScript para a funcionalidade Histórico de Estoque do PCP Robotizado.
 */

export type SituacaoEstoqueTipo =
  | 'utilizacao_livre'
  | 'segmento_estoque'
  | 'transito_te'
  | 'controle_qualidade'
  | 'restrito'
  | 'bloqueado'
  | 'devolucoes'

export interface SituacoesValores {
  somatorio: number
  utilizacao_livre: number
  segmento_estoque: number
  transito_te: number
  controle_qualidade: number
  restrito: number
  bloqueado: number
  devolucoes: number
}

export interface StockHistorySnapshotRecord {
  id?: string
  data_referencia: string
  data_hora_captura?: string
  empresa: string
  centro: string
  deposito: string
  codigo_sap: string
  descricao_material: string
  lote: string
  tipo_material: string
  familia: string
  linha_producao: string
  proprietario: string
  terceiro?: string
  grupo_estoque: string
  classificacao: string
  situacao_estoque: SituacaoEstoqueTipo
  quantidade: number
  unidade_original: string
  quantidade_toneladas: number
  origem_informacao?: string
  status_integracao?: string
  detalhes_json?: Record<string, any>
  created?: string
  updated?: string
}

export interface StockHistoryParamRecord {
  id?: string
  tipo_parametro: 'GRUPO' | 'CLASSIFICACAO' | 'REGRA' | 'CAPTURA'
  codigo: string
  nome: string
  descricao?: string
  grupo_pai?: string
  ordem: number
  empresa?: string
  centro?: string
  deposito?: string
  terceiro?: string
  tipo_material?: string
  linha_producao?: string
  codigo_material_pattern?: string
  grupo_mercadorias_matkl?: string
  categoria_estoque_especial?: string
  prioridade?: number
  vigencia_inicio?: string
  vigencia_fim?: string
  estoque_minimo_t?: number
  estoque_maximo_t?: number
  estoque_ideal_t?: number
  limite_alerta_amarelo_t?: number
  limite_alerta_vermelho_t?: number
  periodicidade_captura?: string
  horario_captura?: string
  ativo: boolean
  config_json?: Record<string, any>
  criado_por?: string
  atualizado_por?: string
  created?: string
  updated?: string
}

export interface MatrizLinhaHierarquia {
  id: string
  grupo_estoque: string // Ex: CIAFAL, CIAFAL / TERCEIROS, ARCELOR, VALLOUREC
  subgrupo?: string // Ex: KS, Sidercentro, Ferradura
  tipo_material: string // Matéria-prima, Semiacabado, Acabado, Subproduto
  classificacao: string // Ex: Matéria-prima L1, Semiacabado Leve, Sucata
  ordem: number
  is_subtotal?: boolean
  is_total_geral?: boolean
  // Valores mapeados por data YYYY-MM-DD
  valores_por_data: Record<string, SituacoesValores>
}

export type PeriodicidadeFiltro =
  | 'DIARIA'
  | 'SEMANAL'
  | 'MENSAL'
  | 'TRIMESTRAL'
  | 'SEMESTRAL'
  | 'ANUAL'
  | 'DATAS_PERSONALIZADAS'

export type CriterioConsolidacao = 'FECHAMENTO' | 'MEDIA'

export interface StockHistoryFilterState {
  empresa: string
  centro: string
  linha_producao: string
  deposito: string
  grupo_estoque: string
  proprietario: string
  terceiro: string
  tipo_material: string
  classificacao: string
  familia: string
  codigo_sap: string
  descricao_material: string
  situacao_estoque: string
  data_inicial: string
  data_final: string
  datas_especificas: string[]
  ano: string
  mes: string
  unidade_medida: string
  periodicidade: PeriodicidadeFiltro
  criterio_consolidacao: CriterioConsolidacao
  termo_pesquisa?: string
}

export interface StockHistoryKPIs {
  estoque_total: number
  estoque_ciafal: number
  estoque_terceiros: number
  estoque_arcelor: number
  estoque_vallourec: number
  estoque_livre: number
  estoque_bloqueado: number
  estoque_cq: number
  estoque_transito: number
  variacao_periodo: number
  variacao_periodo_pct: number | null
  data_mais_recente: string
  data_anterior_comparada?: string
}

export interface ComparativoDuasDatasResult {
  data_inicial: string
  data_final: string
  estoque_inicial_t: number
  estoque_final_t: number
  variacao_absoluta_t: number
  variacao_percentual: number | null // null se inicial = 0 (mostrar "não aplicável")
  estoque_medio_t: number
  maior_estoque_t: number
  menor_estoque_t: number
  has_data_inicial: boolean
  has_data_final: boolean
  direcao_variacao: 'AUMENTO' | 'REDUCAO' | 'ESTABILIDADE'
}

export interface SavedQueryRecord {
  id?: string
  nome: string
  descricao?: string
  user_id?: string
  filtros_json: StockHistoryFilterState
  visao: 'SINTETICA' | 'ANALITICA'
  is_padrao?: boolean
  created?: string
}
