import { MatrizLinhaHierarquia, SituacoesValores } from '../types/pcp-stock-history'

export function createEmptySituacoes(): SituacoesValores {
  return {
    somatorio: 0,
    utilizacao_livre: 0,
    segmento_estoque: 0,
    transito_te: 0,
    controle_qualidade: 0,
    restrito: 0,
    bloqueado: 0,
    devolucoes: 0,
  }
}

/**
 * Estrutura canônica obrigatória do relatório ANO 2026 prescrita na especificação:
 * - CIAFAL (MP, Semiacabado, Acabado, Subproduto) + Subtotal
 * - CIAFAL / TERCEIROS (KS, Sidercentro, Ferradura) + Subtotal
 * - ARCELOR (MP, Semiacabado, Acabado, Subproduto) + Subtotal
 * - VALLOUREC (MP, Semiacabado, Acabado, Subproduto) + Subtotal
 * - TOTAL GERAL
 */
export interface HierarquiaDefinicao {
  id: string
  grupo_estoque: string
  subgrupo?: string
  tipo_material: string
  classificacao: string
  ordem: number
}

export const HIERARQUIA_ANO_2026_DEFINICAO: HierarquiaDefinicao[] = [
  // 1. CIAFAL
  {
    id: 'ciafal_mp_l1',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Matéria-prima',
    classificacao: 'Matéria-prima L1',
    ordem: 10,
  },
  {
    id: 'ciafal_mp_l2',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Matéria-prima',
    classificacao: 'Matéria-prima L2',
    ordem: 11,
  },
  {
    id: 'ciafal_mp_sdc',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Matéria-prima',
    classificacao: 'Matéria-prima SDC',
    ordem: 12,
  },
  {
    id: 'ciafal_mp_lpp',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Matéria-prima',
    classificacao: 'Matéria-prima LPP',
    ordem: 13,
  },
  {
    id: 'ciafal_semi_leve',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Leve',
    ordem: 20,
  },
  {
    id: 'ciafal_semi_pesado',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Pesado',
    ordem: 21,
  },
  {
    id: 'ciafal_semi_importado',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Semiacabado',
    classificacao: 'Importado Semiacabado',
    ordem: 22,
  },
  {
    id: 'ciafal_acab_leve',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Acabado',
    classificacao: 'Perfil Leve',
    ordem: 30,
  },
  {
    id: 'ciafal_acab_pesado',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Acabado',
    classificacao: 'Perfil Pesado',
    ordem: 31,
  },
  {
    id: 'ciafal_acab_lpp',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Acabado',
    classificacao: 'Perfil LPP',
    ordem: 32,
  },
  {
    id: 'ciafal_acab_revenda',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Acabado',
    classificacao: 'Revenda',
    ordem: 33,
  },
  {
    id: 'ciafal_acab_importado',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Acabado',
    classificacao: 'Importado',
    ordem: 34,
  },
  {
    id: 'ciafal_sub_sucata',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Subproduto',
    classificacao: 'Sucata',
    ordem: 40,
  },
  {
    id: 'ciafal_sub_carepa',
    grupo_estoque: 'CIAFAL',
    tipo_material: 'Subproduto',
    classificacao: 'Carepa',
    ordem: 41,
  },

  // 2. CIAFAL / TERCEIROS - KS
  {
    id: 'ks_mp_l1',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'KS',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL1 (KS)',
    ordem: 110,
  },
  {
    id: 'ks_mp_l2',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'KS',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL2 (KS)',
    ordem: 111,
  },
  {
    id: 'ks_semi_pesado',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'KS',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Pesado (KS)',
    ordem: 112,
  },
  {
    id: 'ks_sub_sucata',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'KS',
    tipo_material: 'Subproduto',
    classificacao: 'Sucata (KS)',
    ordem: 113,
  },
  {
    id: 'ks_sub_carepa',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'KS',
    tipo_material: 'Subproduto',
    classificacao: 'Carepa (KS)',
    ordem: 114,
  },

  // 2. CIAFAL / TERCEIROS - Sidercentro
  {
    id: 'sdc_acab_prod',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Acabado',
    classificacao: 'Produto Acabado (SDC)',
    ordem: 120,
  },
  {
    id: 'sdc_mp',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Matéria-prima',
    classificacao: 'MP SDC',
    ordem: 121,
  },
  {
    id: 'sdc_semi_importado',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Semiacabado',
    classificacao: 'Importado Semiacabado (SDC)',
    ordem: 122,
  },
  {
    id: 'sdc_semi_pesado',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Pesado (SDC)',
    ordem: 123,
  },
  {
    id: 'sdc_semi_leve',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Leve (SDC)',
    ordem: 124,
  },
  {
    id: 'sdc_sub_carepa',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Subproduto',
    classificacao: 'Carepa (SDC)',
    ordem: 125,
  },
  {
    id: 'sdc_sub_sucata',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Sidercentro',
    tipo_material: 'Subproduto',
    classificacao: 'Sucata (SDC)',
    ordem: 126,
  },

  // 2. CIAFAL / TERCEIROS - Ferradura
  {
    id: 'ferr_mp_l1',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL1 (Ferradura)',
    ordem: 130,
  },
  {
    id: 'ferr_mp_l2',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL2 (Ferradura)',
    ordem: 131,
  },
  {
    id: 'ferr_semi_pesado',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Pesado (Ferradura)',
    ordem: 132,
  },
  {
    id: 'ferr_semi_leve',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Leve (Ferradura)',
    ordem: 133,
  },
  {
    id: 'ferr_acab_leve',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Acabado',
    classificacao: 'Perfil Leve (Ferradura)',
    ordem: 134,
  },
  {
    id: 'ferr_acab_pesado',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Acabado',
    classificacao: 'Perfil Pesado (Ferradura)',
    ordem: 135,
  },
  {
    id: 'ferr_sub_sucata',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Subproduto',
    classificacao: 'Sucata (Ferradura)',
    ordem: 136,
  },
  {
    id: 'ferr_sub_carepa',
    grupo_estoque: 'CIAFAL / TERCEIROS',
    subgrupo: 'Ferradura',
    tipo_material: 'Subproduto',
    classificacao: 'Carepa (Ferradura)',
    ordem: 137,
  },

  // 3. ARCELOR
  {
    id: 'arcelor_mp_sap',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Matéria-prima',
    classificacao: 'Matéria-prima SAP Arcelor',
    ordem: 210,
  },
  {
    id: 'arcelor_mp_l1',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL1 (Arcelor)',
    ordem: 211,
  },
  {
    id: 'arcelor_mp_l2',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL2 (Arcelor)',
    ordem: 212,
  },
  {
    id: 'arcelor_semi_leve_pesado',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Leve/Pesado (Arcelor)',
    ordem: 220,
  },
  {
    id: 'arcelor_acab_faturado',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Acabado',
    classificacao: 'Acabado Faturado (Arcelor)',
    ordem: 230,
  },
  {
    id: 'arcelor_acab_nao_faturado',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Acabado',
    classificacao: 'Acabado Não Faturado (Arcelor)',
    ordem: 231,
  },
  {
    id: 'arcelor_sub_consolidado',
    grupo_estoque: 'ARCELOR',
    tipo_material: 'Subproduto',
    classificacao: 'Subproduto Consolidado (Arcelor)',
    ordem: 240,
  },

  // 4. VALLOUREC
  {
    id: 'vallourec_mp_l1',
    grupo_estoque: 'VALLOUREC',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL1 (Vallourec)',
    ordem: 310,
  },
  {
    id: 'vallourec_mp_l2',
    grupo_estoque: 'VALLOUREC',
    tipo_material: 'Matéria-prima',
    classificacao: 'MPL2 (Vallourec)',
    ordem: 311,
  },
  {
    id: 'vallourec_semi_leve_pesado',
    grupo_estoque: 'VALLOUREC',
    tipo_material: 'Semiacabado',
    classificacao: 'Semiacabado Leve/Pesado (Vallourec)',
    ordem: 320,
  },
  {
    id: 'vallourec_acab_faturado',
    grupo_estoque: 'VALLOUREC',
    tipo_material: 'Acabado',
    classificacao: 'Acabado Faturado (Vallourec)',
    ordem: 330,
  },
  {
    id: 'vallourec_acab_nao_faturado',
    grupo_estoque: 'VALLOUREC',
    tipo_material: 'Acabado',
    classificacao: 'Acabado Não Faturado (Vallourec)',
    ordem: 331,
  },
  {
    id: 'vallourec_sub_consolidado',
    grupo_estoque: 'VALLOUREC',
    tipo_material: 'Subproduto',
    classificacao: 'Subproduto Consolidado (Vallourec)',
    ordem: 340,
  },
]
