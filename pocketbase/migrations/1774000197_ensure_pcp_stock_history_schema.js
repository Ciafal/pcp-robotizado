/// <reference path="../pb_data/types.d.ts" />
// ---------------------------------------------------------------------------
// 1774000197 — Ensure: schema do Módulo Histórico de Estoque do PCP Robotizado
//
// Contexto: a migration 1774000196 foi marcada como "applied" mas as
// collections pcp_stock_history_* não existem no live (mesmo padrão já visto
// em 1774000190/191). Esta migration garante a existência das collections e
// das permissões pcp.stock_history.*, com o seed canônico dos parâmetros.
// 100% idempotente: se a collection já existe, não faz nada.
// ---------------------------------------------------------------------------

migrate(
  (app) => {
    // 1. pcp_stock_history_snapshots
    if (!app.hasTable('pcp_stock_history_snapshots')) {
      const colSnap = new Collection({
        name: 'pcp_stock_history_snapshots',
        type: 'base',
        fields: [
          { name: 'data_referencia', type: 'text', required: true }, // YYYY-MM-DD
          { name: 'data_hora_captura', type: 'text', required: true },
          { name: 'empresa', type: 'text', required: true }, // CIAFAL, ARCELOR, VALLOUREC, etc.
          { name: 'centro', type: 'text' },
          { name: 'deposito', type: 'text' },
          { name: 'codigo_sap', type: 'text' },
          { name: 'descricao_material', type: 'text' },
          { name: 'lote', type: 'text' },
          { name: 'tipo_material', type: 'text' }, // Matéria-prima, Semiacabado, Acabado, Subproduto
          { name: 'familia', type: 'text' },
          { name: 'linha_producao', type: 'text' }, // L1, L2, SDC, LPP, etc.
          { name: 'proprietario', type: 'text' }, // CIAFAL, ARCELOR, VALLOUREC, TERCEIRO
          { name: 'terceiro', type: 'text' }, // KS, Sidercentro, Ferradura, etc.
          { name: 'grupo_estoque', type: 'text' }, // CIAFAL, CIAFAL / TERCEIROS, ARCELOR, VALLOUREC
          { name: 'classificacao', type: 'text' }, // Matéria-prima L1, Semiacabado Leve, Perfil Pesado...
          { name: 'situacao_estoque', type: 'text', required: true }, // livre, segmento, transito, cq, restrito, bloqueado, devolucoes
          { name: 'quantidade', type: 'number' },
          { name: 'unidade_original', type: 'text' }, // t, kg, PC, etc.
          { name: 'quantidade_toneladas', type: 'number', required: true },
          { name: 'origem_informacao', type: 'text' }, // SAP_RFC, PLANILHA_HISTORICO, MANUAL_AUDIT, SNAPSHOT_DIARIO
          { name: 'status_integracao', type: 'text' }, // SUCESSO, PENDENTE_SAP, PARCIAL, ERRO_CONEXAO
          { name: 'versao_revisao', type: 'number' },
          { name: 'reprocessamento_motivo', type: 'text' },
          { name: 'falha_detalhes', type: 'text' },
          { name: 'metadata', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_sh_snap_data ON pcp_stock_history_snapshots (data_referencia)',
          'CREATE INDEX idx_sh_snap_grupo ON pcp_stock_history_snapshots (grupo_estoque)',
          'CREATE INDEX idx_sh_snap_empresa ON pcp_stock_history_snapshots (empresa)',
          'CREATE INDEX idx_sh_snap_situacao ON pcp_stock_history_snapshots (situacao_estoque)',
          'CREATE INDEX idx_sh_snap_mat ON pcp_stock_history_snapshots (codigo_sap)',
          'CREATE UNIQUE INDEX idx_sh_snap_uniq ON pcp_stock_history_snapshots (data_referencia, centro, deposito, codigo_sap, lote, situacao_estoque, proprietario)',
        ],
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: null, // Imutável por padrão no client
      })
      app.save(colSnap)
    }

    // 2. pcp_stock_history_params
    if (!app.hasTable('pcp_stock_history_params')) {
      const colParams = new Collection({
        name: 'pcp_stock_history_params',
        type: 'base',
        fields: [
          { name: 'tipo_parametro', type: 'text', required: true }, // GRUPO, CLASSIFICACAO, REGRA, CAPTURA
          { name: 'codigo', type: 'text', required: true },
          { name: 'nome', type: 'text', required: true },
          { name: 'descricao', type: 'text' },
          { name: 'grupo_pai', type: 'text' }, // Ex: CIAFAL, CIAFAL / TERCEIROS, ARCELOR, VALLOUREC
          { name: 'ordem', type: 'number' },
          { name: 'empresa', type: 'text' },
          { name: 'centro', type: 'text' },
          { name: 'deposito', type: 'text' },
          { name: 'terceiro', type: 'text' },
          { name: 'linha_producao', type: 'text' },
          { name: 'tipo_material', type: 'text' },
          { name: 'grupo_mercadorias_matkl', type: 'text' },
          { name: 'codigo_material_pattern', type: 'text' },
          { name: 'categoria_estoque_especial', type: 'text' },
          { name: 'prioridade', type: 'number' },
          { name: 'vigencia_inicio', type: 'text' },
          { name: 'vigencia_fim', type: 'text' },
          { name: 'estoque_minimo_t', type: 'number' },
          { name: 'estoque_ideal_t', type: 'number' },
          { name: 'estoque_maximo_t', type: 'number' },
          { name: 'limite_alerta_amarelo_t', type: 'number' },
          { name: 'limite_alerta_vermelho_t', type: 'number' },
          { name: 'periodicidade_captura', type: 'text' }, // DIARIA, FECHAMENTO_DIA, MANUAL
          { name: 'horario_captura', type: 'text' }, // "23:50"
          { name: 'ativo', type: 'bool' },
          { name: 'config_json', type: 'json' },
          { name: 'criado_por', type: 'text' },
          { name: 'atualizado_por', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_sh_param_tipo ON pcp_stock_history_params (tipo_parametro)',
          'CREATE INDEX idx_sh_param_codigo ON pcp_stock_history_params (codigo)',
          'CREATE INDEX idx_sh_param_grupo ON pcp_stock_history_params (grupo_pai)',
          'CREATE INDEX idx_sh_param_ativo ON pcp_stock_history_params (ativo)',
        ],
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
      })
      app.save(colParams)
    }

    // 3. pcp_stock_history_saved_queries
    if (!app.hasTable('pcp_stock_history_saved_queries')) {
      const colQueries = new Collection({
        name: 'pcp_stock_history_saved_queries',
        type: 'base',
        fields: [
          { name: 'titulo', type: 'text', required: true },
          { name: 'descricao', type: 'text' },
          { name: 'user_id', type: 'text', required: true },
          { name: 'user_name', type: 'text' },
          { name: 'visao_padrao', type: 'text' }, // SINTETICA ou ANALITICA
          { name: 'filtros_json', type: 'json' },
          { name: 'colunas_selecionadas', type: 'json' },
          { name: 'publica', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_sh_query_user ON pcp_stock_history_saved_queries (user_id)'],
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
      })
      app.save(colQueries)
    }

    // 4. Permissões pcp.stock_history.* + vínculo com papéis
    try {
      const permsCol = app.findCollectionByNameOrId('pcp_permissions')
      const rolesCol = app.findCollectionByNameOrId('pcp_roles')
      const rolePermsCol = app.findCollectionByNameOrId('pcp_role_permissions')

      const stockPermissions = [
        {
          name: 'Consultar Histórico de Estoque',
          key: 'pcp.stock_history.view',
          category: 'ESTOQUE',
          description:
            'Permite visualizar o relatório matriz de consulta histórica e evolução de estoque',
          is_critical: false,
        },
        {
          name: 'Exportar Relatórios de Histórico de Estoque',
          key: 'pcp.stock_history.export',
          category: 'ESTOQUE',
          description:
            'Permite gerar PDF, exportar Excel, imprimir e enviar por e-mail os dados históricos',
          is_critical: false,
        },
        {
          name: 'Executar Análise de IA em Histórico de Estoque',
          key: 'pcp.stock_history.ia',
          category: 'ESTOQUE',
          description:
            'Permite invocar a IA corporativa para emitir diagnóstico e parecer sobre o estoque histórico',
          is_critical: false,
        },
        {
          name: 'Atualizar Dados SAP de Histórico',
          key: 'pcp.stock_history.sync_sap',
          category: 'ESTOQUE',
          description: 'Permite disparar captura manual ou forçar sincronização de saldos SAP ECC',
          is_critical: true,
        },
        {
          name: 'Parametrizar Histórico de Estoque',
          key: 'pcp.stock_history.params',
          category: 'ESTOQUE',
          description:
            'Permite configurar grupos, classificações, limites e regras de classificação',
          is_critical: true,
        },
        {
          name: 'Consultar Logs e Auditoria de Histórico',
          key: 'pcp.stock_history.audit',
          category: 'ESTOQUE',
          description: 'Permite auditar consultas administrativas, exportações e reprocessamentos',
          is_critical: true,
        },
        {
          name: 'Rotina de Migração de Histórico',
          key: 'pcp.stock_history.migrate',
          category: 'ESTOQUE',
          description: 'Permite executar rotinas administrativas de carga de planilhas históricas',
          is_critical: true,
        },
      ]

      for (const p of stockPermissions) {
        let permRec = null
        try {
          permRec = app.findFirstRecordByData('pcp_permissions', 'key', p.key)
        } catch (_) {}

        if (!permRec) {
          permRec = new Record(permsCol, p)
          app.save(permRec)
        }

        // Se a permissão antiga pc p.stock_history.ai existir, migrar o vínculo
        try {
          const oldPerms = app.findRecordsByFilter(
            'pcp_permissions',
            "key = 'pcp.stock_history.ai'",
            '',
            10,
            0,
          )
          for (const old of oldPerms) {
            old.set('key', 'pcp.stock_history.ia')
            app.save(old)
          }
        } catch (_) {}

        const roleCodes = p.is_critical
          ? ['PCP_ADMIN']
          : ['PCP_ADMIN', 'PCP_PROGRAMMER', 'EXECUTIVE_VIEWER', 'AUDITOR']

        for (const rc of roleCodes) {
          try {
            const roleRec = app.findFirstRecordByData('pcp_roles', 'code', rc)
            if (roleRec && permRec) {
              const existingLink = app.findRecordsByFilter(
                'pcp_role_permissions',
                `role_id = '${roleRec.id}' && permission_id = '${permRec.id}'`,
                '',
                1,
                0,
              )
              if (existingLink.length === 0) {
                const linkRec = new Record(rolePermsCol, {
                  role_id: roleRec.id,
                  permission_id: permRec.id,
                })
                app.save(linkRec)
              }
            }
          } catch (_) {}
        }
      }
    } catch (permErr) {
      console.warn('[1774000197] erro ao registrar permissoes pcp.stock_history.*:', permErr)
    }

    // 5. Seed dos Parâmetros Hierárquicos Canônicos (ANO 2026)
    try {
      const colParams = app.findCollectionByNameOrId('pcp_stock_history_params')

      const seedParams = [
        // Grupos principais
        {
          tipo_parametro: 'GRUPO',
          codigo: 'GRP_CIAFAL',
          nome: 'CIAFAL',
          descricao: 'Materiais e produtos sob gestão direta Ciafal',
          ordem: 1,
          ativo: true,
        },
        {
          tipo_parametro: 'GRUPO',
          codigo: 'GRP_CIAFAL_TERCEIROS',
          nome: 'CIAFAL / TERCEIROS',
          descricao:
            'Materiais Ciafal em poder de parceiros e industrializadores (KS, Sidercentro, Ferradura)',
          ordem: 2,
          ativo: true,
        },
        {
          tipo_parametro: 'GRUPO',
          codigo: 'GRP_ARCELOR',
          nome: 'ARCELOR',
          descricao: 'Estoques e materiais de parceria e faturamento Arcelor',
          ordem: 3,
          ativo: true,
        },
        {
          tipo_parametro: 'GRUPO',
          codigo: 'GRP_VALLOUREC',
          nome: 'VALLOUREC',
          descricao: 'Estoques e materiais Vallourec',
          ordem: 4,
          ativo: true,
        },

        // Classificações CIAFAL
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_MP_L1',
          nome: 'Matéria-prima L1',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Matéria-prima',
          ordem: 10,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_MP_L2',
          nome: 'Matéria-prima L2',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Matéria-prima',
          ordem: 11,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_MP_SDC',
          nome: 'Matéria-prima SDC',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Matéria-prima',
          ordem: 12,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_MP_LPP',
          nome: 'Matéria-prima LPP',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Matéria-prima',
          ordem: 13,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_SEMI_LEVE',
          nome: 'Semiacabado Leve',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Semiacabado',
          ordem: 20,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_SEMI_PESADO',
          nome: 'Semiacabado Pesado',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Semiacabado',
          ordem: 21,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_SEMI_IMPORTADO',
          nome: 'Importado Semiacabado',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Semiacabado',
          ordem: 22,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_ACAB_PERFIL_LEVE',
          nome: 'Perfil Leve',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Acabado',
          ordem: 30,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_ACAB_PERFIL_PESADO',
          nome: 'Perfil Pesado',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Acabado',
          ordem: 31,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_ACAB_PERFIL_LPP',
          nome: 'Perfil LPP',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Acabado',
          ordem: 32,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_ACAB_REVENDA',
          nome: 'Revenda',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Acabado',
          ordem: 33,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_ACAB_IMPORTADO',
          nome: 'Importado',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Acabado',
          ordem: 34,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_SUB_SUCATA',
          nome: 'Sucata',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Subproduto',
          ordem: 40,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'CIAFAL_SUB_CAREPA',
          nome: 'Carepa',
          grupo_pai: 'CIAFAL',
          tipo_material: 'Subproduto',
          ordem: 41,
          ativo: true,
        },

        // Classificações CIAFAL / TERCEIROS (KS, Sidercentro, Ferradura)
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_KS_MPL1',
          nome: 'KS - MPL1',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'KS',
          tipo_material: 'Matéria-prima',
          ordem: 101,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_KS_MPL2',
          nome: 'KS - MPL2',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'KS',
          tipo_material: 'Matéria-prima',
          ordem: 102,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_KS_SEMI_PESADO',
          nome: 'KS - Semiacabado Pesado',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'KS',
          tipo_material: 'Semiacabado',
          ordem: 103,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_KS_SUCATA',
          nome: 'KS - Sucata',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'KS',
          tipo_material: 'Subproduto',
          ordem: 104,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_KS_CAREPA',
          nome: 'KS - Carepa',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'KS',
          tipo_material: 'Subproduto',
          ordem: 105,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_PRODUTO_ACABADO',
          nome: 'Sidercentro - Produto Acabado',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Acabado',
          ordem: 110,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_MP_SDC',
          nome: 'Sidercentro - MP SDC',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Matéria-prima',
          ordem: 111,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_IMPORTADO_SEMI',
          nome: 'Sidercentro - Importado Semiacabado',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Semiacabado',
          ordem: 112,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_SEMI_PESADO',
          nome: 'Sidercentro - Semiacabado Pesado',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Semiacabado',
          ordem: 113,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_SEMI_LEVE',
          nome: 'Sidercentro - Semiacabado Leve',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Semiacabado',
          ordem: 114,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_CAREPA',
          nome: 'Sidercentro - Carepa',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Subproduto',
          ordem: 115,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_SDC_SUCATA',
          nome: 'Sidercentro - Sucata',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Sidercentro',
          tipo_material: 'Subproduto',
          ordem: 116,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_MPL1',
          nome: 'Ferradura - MPL1',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Matéria-prima',
          ordem: 120,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_MPL2',
          nome: 'Ferradura - MPL2',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Matéria-prima',
          ordem: 121,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_SEMI_PESADO',
          nome: 'Ferradura - Semiacabado Pesado',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Semiacabado',
          ordem: 122,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_SEMI_LEVE',
          nome: 'Ferradura - Semiacabado Leve',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Semiacabado',
          ordem: 123,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_PERFIL_LEVE',
          nome: 'Ferradura - Perfil Leve',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Acabado',
          ordem: 124,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_PERFIL_PESADO',
          nome: 'Ferradura - Perfil Pesado',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Acabado',
          ordem: 125,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_SUCATA',
          nome: 'Ferradura - Sucata',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Subproduto',
          ordem: 126,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'TERC_FERR_CAREPA',
          nome: 'Ferradura - Carepa',
          grupo_pai: 'CIAFAL / TERCEIROS',
          terceiro: 'Ferradura',
          tipo_material: 'Subproduto',
          ordem: 127,
          ativo: true,
        },

        // Classificações ARCELOR
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_MP_SAP',
          nome: 'Matéria-prima SAP Arcelor',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Matéria-prima',
          ordem: 201,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_MP_L1',
          nome: 'Matéria-prima L1',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Matéria-prima',
          ordem: 202,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_MP_L2',
          nome: 'Matéria-prima L2',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Matéria-prima',
          ordem: 203,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_SEMI_LEVE_PESADO',
          nome: 'Semiacabado Leve / Pesado',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Semiacabado',
          ordem: 204,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_ACAB_FATURADO',
          nome: 'Acabado Faturado',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Acabado',
          ordem: 205,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_ACAB_NAO_FATURADO',
          nome: 'Acabado Não Faturado',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Acabado',
          ordem: 206,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'ARCELOR_SUBPRODUTO',
          nome: 'Subproduto Consolidado',
          grupo_pai: 'ARCELOR',
          tipo_material: 'Subproduto',
          ordem: 207,
          ativo: true,
        },

        // Classificações VALLOUREC
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'VALLOUREC_MP_L1',
          nome: 'Matéria-prima L1',
          grupo_pai: 'VALLOUREC',
          tipo_material: 'Matéria-prima',
          ordem: 301,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'VALLOUREC_MP_L2',
          nome: 'Matéria-prima L2',
          grupo_pai: 'VALLOUREC',
          tipo_material: 'Matéria-prima',
          ordem: 302,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'VALLOUREC_SEMI_LEVE_PESADO',
          nome: 'Semiacabado Leve / Pesado',
          grupo_pai: 'VALLOUREC',
          tipo_material: 'Semiacabado',
          ordem: 303,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'VALLOUREC_ACAB_FATURADO',
          nome: 'Acabado Faturado',
          grupo_pai: 'VALLOUREC',
          tipo_material: 'Acabado',
          ordem: 304,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'VALLOUREC_ACAB_NAO_FATURADO',
          nome: 'Acabado Não Faturado',
          grupo_pai: 'VALLOUREC',
          tipo_material: 'Acabado',
          ordem: 305,
          ativo: true,
        },
        {
          tipo_parametro: 'CLASSIFICACAO',
          codigo: 'VALLOUREC_SUBPRODUTO',
          nome: 'Subproduto Consolidado',
          grupo_pai: 'VALLOUREC',
          tipo_material: 'Subproduto',
          ordem: 306,
          ativo: true,
        },

        // Configuração de Captura Diária SAP
        {
          tipo_parametro: 'CAPTURA',
          codigo: 'CAPTURA_SAP_DIARIA',
          nome: 'Captura Noturna SAP',
          descricao:
            'Execução programada no fechamento do dia registrando snapshots de estoque (tabelas MARA/MAKT/MARC/MARD/MCHB/MCHA/MBEW/MSKA/MSKU/MSLB/T001W/T001L)',
          periodicidade_captura: 'FECHAMENTO_DIA',
          horario_captura: '23:00',
          ativo: true,
          config_json: {
            tabelas_sap: [
              'MARA',
              'MAKT',
              'MARC',
              'MARD',
              'MCHB',
              'MCHA',
              'MBEW',
              'MSKA',
              'MSKU',
              'MSLB',
              'T001W',
              'T001L',
            ],
            retries: 3,
            timeout_ms: 60000,
          },
        },
      ]

      for (const item of seedParams) {
        try {
          const exists = app.findFirstRecordByData(
            'pcp_stock_history_params',
            'codigo',
            item.codigo,
          )
          if (!exists) {
            const r = new Record(colParams, item)
            app.save(r)
          }
        } catch (_) {
          try {
            const r = new Record(colParams, item)
            app.save(r)
          } catch (seedItemErr) {
            console.warn('[1774000197] falha seed parametro:', item.codigo, seedItemErr)
          }
        }
      }
    } catch (seedErr) {
      console.warn('[1774000197] erro no seed de parametros de estoque:', seedErr)
    }
  },
  (app) => {
    // Down noop: não destruir dados do módulo (a 196 já tem o down real)
    try {
    } catch (_) {}
  },
)
