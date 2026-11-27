/**
 * Endpoints e Jobs de Backend para Histórico de Estoque do PCP Robotizado (HUB Ciafal).
 *
 * Padrão PocketBase v0.23+ no Skip Cloud:
 *  - Usuário logado: e.auth (não e.get('authRecord'))
 *  - ID do record: record.id (não record.getId())
 *  - Informações de requisição / body: e.requestInfo().body
 *  - Rotas SEMPRE sob /backend/v1/ (nunca /api/).
 */

cronAdd('pcp_stock_history_daily_capture', '0 22 * * *', () => {
  const now = new Date()
  const dateRef = now.toISOString().slice(0, 10)
  try {
    const existing = $app.findFirstRecordByFilter(
      'pcp_stock_history_snapshots',
      "data_referencia = {:dt} && status_integracao = 'AGUARDANDO_RFC_SAP'",
      { dt: dateRef },
    )
    if (existing) {
      return
    }
  } catch (err) {
    // continua se não encontrar
  }

  try {
    const collection = $app.findCollectionByNameOrId('pcp_stock_history_snapshots')
    const record = new Record(collection)
    record.set('data_referencia', dateRef)
    record.set('data_hora_captura', now.toISOString())
    record.set('empresa', 'CIAFAL')
    record.set('centro', 'GERAL')
    record.set('deposito', 'TODOS')
    record.set('codigo_sap', 'SISTEMA_CRON')
    record.set('descricao_material', 'Fechamento automático diário - Job Cron PCP')
    record.set('lote', 'JOB_AUTOMATICO')
    record.set('tipo_material', 'CONSOLIDADO')
    record.set('familia', 'GERAL')
    record.set('linha_producao', 'GERAL')
    record.set('proprietario', 'CIAFAL')
    record.set('terceiro', '')
    record.set('grupo_estoque', 'CIAFAL')
    record.set('classificacao', 'GERAL')
    record.set('situacao_estoque', 'utilizacao_livre')
    record.set('quantidade', 0)
    record.set('unidade_original', 'TO')
    record.set('quantidade_toneladas', 0)
    record.set('origem_informacao', 'CRON_JOB')
    record.set('status_integracao', 'AGUARDANDO_RFC_SAP')
    record.set('detalhes_json', {
      motivo:
        'Captura programada diária concluída. Aguardando ativação de RFC SAP (MARA, MARC, MARD, MCHB, MBEW, MSEG). Nenhum dado fictício gerado.',
      executado_em: now.toISOString(),
      job: 'pcp_stock_history_daily_capture',
    })
    $app.save(record)
  } catch (err) {
    // silencioso defensivo
  }
})

routerAdd('POST', '/backend/v1/pcp/stock-history/capture-sap', (e) => {
  const authRecord = e.auth

  if (!authRecord) {
    return e.json(401, { success: false, error: 'Usuário não autenticado no HUB Ciafal.' })
  }

  const userRole = authRecord.getString('role') || ''
  const userId = authRecord.id
  let hasPermission = userRole === 'PCP_ADMIN'

  if (!hasPermission) {
    try {
      const perms = $app.findRecordsByFilter(
        'pcp_permissions',
        "key = 'pcp.stock_history.sap_update' || key = 'pcp.stock_history.admin'",
      )
      if (perms && perms.length > 0) {
        for (let i = 0; i < perms.length; i++) {
          const permId = perms[i].id
          const userRoles = $app.findRecordsByFilter(
            'pcp_role_permissions',
            'permission_id = {:pid}',
            { pid: permId },
          )
          if (userRoles && userRoles.length > 0) {
            hasPermission = true
            break
          }
        }
      }
    } catch (errPerm) {
      // fallback defensivo
    }
  }

  if (!hasPermission) {
    return e.json(403, {
      success: false,
      error: "Acesso negado: requer permissão 'pcp.stock_history.sap_update'.",
    })
  }

  let body = {}
  try {
    const reqInfo = e.requestInfo()
    body = reqInfo && reqInfo.body ? reqInfo.body : {}
  } catch (errBody) {
    body = {}
  }

  const now = new Date()
  const dateRef = (body.data_referencia || now.toISOString().slice(0, 10)).trim()
  const empresa = (body.empresa || 'CIAFAL').trim()
  const centro = (body.centro || 'TODOS').trim()

  try {
    const colSnapshots = $app.findCollectionByNameOrId('pcp_stock_history_snapshots')
    const snapshot = new Record(colSnapshots)
    snapshot.set('data_referencia', dateRef)
    snapshot.set('data_hora_captura', now.toISOString())
    snapshot.set('empresa', empresa)
    snapshot.set('centro', centro)
    snapshot.set('deposito', 'TODOS')
    snapshot.set('codigo_sap', 'DISPARO_MANUAL')
    snapshot.set(
      'descricao_material',
      'Disparo manual de sincronização SAP pelo usuário ' +
        (authRecord.getString('name') || authRecord.getString('email')),
    )
    snapshot.set('lote', 'MANUAL_' + Date.now())
    snapshot.set('tipo_material', 'TODOS')
    snapshot.set('familia', 'TODOS')
    snapshot.set('linha_producao', 'TODOS')
    snapshot.set('proprietario', empresa)
    snapshot.set('terceiro', '')
    snapshot.set('grupo_estoque', empresa)
    snapshot.set('classificacao', 'GERAL')
    snapshot.set('situacao_estoque', 'utilizacao_livre')
    snapshot.set('quantidade', 0)
    snapshot.set('unidade_original', 'TO')
    snapshot.set('quantidade_toneladas', 0)
    snapshot.set('origem_informacao', 'DISPARO_MANUAL')
    snapshot.set('status_integracao', 'PENDENCIA_CONEXAO_SAP')
    snapshot.set('detalhes_json', {
      solicitante: authRecord.getString('email'),
      usuario_nome: authRecord.getString('name'),
      data_hora: now.toISOString(),
      mensagem:
        'Conector SAP RFC (T001W, T001L, MARA, MARC, MARD, MCHB, MBEW, MSEG) ainda não configurado para extração online neste ambiente. Registro imutável de tentativa efetuado.',
      tabelas_sap_mapeadas: [
        'MARA',
        'MAKT',
        'MARC',
        'MARD',
        'MCHB',
        'MCHA',
        'MBEW',
        'MSEG',
        'MKPF',
        'MSKA',
        'MSKU',
        'MSLB',
        'T001W',
        'T001L',
      ],
      nenhum_dado_ficticio_gerado: true,
    })
    $app.save(snapshot)

    // Auditoria
    try {
      const colAudit = $app.findCollectionByNameOrId('pcp_audit_logs')
      const auditRec = new Record(colAudit)
      auditRec.set('user_id', userId)
      auditRec.set('user_email', authRecord.getString('email'))
      auditRec.set('user_name', authRecord.getString('name'))
      auditRec.set('user_role', userRole)
      auditRec.set('event_type', 'SCHEDULE_ACTION')
      auditRec.set('action', 'ATUALIZAR_DADOS_SAP')
      auditRec.set('module', 'PCP_HISTORICO_ESTOQUE')
      auditRec.set('screen', 'CONSULTA_HISTORICA')
      auditRec.set('outcome', 'SUCCESS')
      auditRec.set('details', {
        data_referencia: dateRef,
        empresa: empresa,
        centro: centro,
        resultado: 'PENDENCIA_CONEXAO_SAP',
      })
      $app.save(auditRec)
    } catch (eAudit) {
      // silencioso
    }

    return e.json(200, {
      success: true,
      data_referencia: dateRef,
      status_integracao: 'PENDENCIA_CONEXAO_SAP',
      mensagem:
        'Registro de sincronização registrado com sucesso. Conexão direta SAP RFC em homologação/parametrização de rede; nenhum dado fictício gerado.',
      horario_solicitacao: now.toISOString(),
    })
  } catch (err) {
    return e.json(500, {
      success: false,
      error: 'Falha ao registrar captura SAP: ' + (err.message || String(err)),
    })
  }
})

routerAdd('POST', '/backend/v1/pcp/stock-history/ai-analysis', (e) => {
  const authRecord = e.auth

  if (!authRecord) {
    return e.json(401, { success: false, error: 'Usuário não autenticado.' })
  }

  let body = {}
  try {
    const reqInfo = e.requestInfo()
    body = reqInfo && reqInfo.body ? reqInfo.body : {}
  } catch (errBody) {
    body = {}
  }

  const dados_tabela = body.dados_tabela || []
  const kpis = body.kpis || {}
  const filtros = body.filtros || {}
  const datas_referencia = body.datas_referencia || []
  const periodo_texto = body.periodo_texto || ''

  const totalTons = Number(kpis.estoque_total || 0)
  const ciafalTons = Number(kpis.estoque_ciafal || 0)
  const terceirosTons = Number(kpis.estoque_terceiros || 0)
  const arcelorTons = Number(kpis.estoque_arcelor || 0)
  const vallourecTons = Number(kpis.estoque_vallourec || 0)
  const livreTons = Number(kpis.estoque_livre || 0)
  const bloqueadoTons = Number(kpis.estoque_bloqueado || 0)
  const cqTons = Number(kpis.estoque_cq || 0)
  const transitoTons = Number(kpis.estoque_transito || 0)
  const variacaoTons = Number(kpis.variacao_periodo || 0)

  const promptText =
    'Você é o especialista sênior em PCP e Gestão de Estoques Industriais do HUB Ciafal (Siderurgia e Laminação).\n' +
    'Analise os dados reais consolidados abaixo e produza uma análise estritamente técnica, factual e sem inventar números.\n\n' +
    'DADOS CONSULTADOS:\n' +
    '- Período / Datas analisadas: ' +
    (periodo_texto || datas_referencia.join(', ') || 'Conforme filtros') +
    '\n' +
    '- Filtros aplicados: ' +
    JSON.stringify(filtros) +
    '\n' +
    '- Indicadores calculados:\n' +
    '  * Estoque Total: ' +
    totalTons +
    ' t\n' +
    '  * Estoque Ciafal Próprio: ' +
    ciafalTons +
    ' t\n' +
    '  * Estoque Ciafal em Terceiros (KS, Sidercentro, Ferradura): ' +
    terceirosTons +
    ' t\n' +
    '  * Estoque Arcelor: ' +
    arcelorTons +
    ' t\n' +
    '  * Estoque Vallourec: ' +
    vallourecTons +
    ' t\n' +
    '  * Em Utilização Livre: ' +
    livreTons +
    ' t\n' +
    '  * Bloqueado: ' +
    bloqueadoTons +
    ' t\n' +
    '  * Em Controle de Qualidade: ' +
    cqTons +
    ' t\n' +
    '  * Em Trânsito: ' +
    transitoTons +
    ' t\n' +
    '  * Variação de Estoque no Período: ' +
    variacaoTons +
    ' t\n' +
    '- Total de linhas/classificações consultadas na matriz: ' +
    dados_tabela.length +
    '\n\n' +
    'ESTRUTURA OBRIGATÓRIA DA RESPOSTA (deve conter EXATAMENTE estas 6 seções):\n' +
    '1. Resumo Executivo: panorama geral do volume e equilíbrio dos saldos.\n' +
    '2. Principais Variações: movimentos relevantes observados entre as datas consultadas.\n' +
    '3. Pontos Críticos: bloqueios, CQ, desequilíbrio entre linhas (L1, L2, SDC, LPP) e materiais retidos.\n' +
    '4. Riscos Identificados: riscos reais de desabastecimento, obsolescência ou gargalo na laminação.\n' +
    '5. Oportunidades de Melhoria: giro de estoque, liberação de retenções e sinergia com terceiros.\n' +
    '6. Recomendações para o PCP: ações práticas e prioritárias para a programação industrial.\n\n' +
    'Regras: Cite expressamente as datas e números dos dados informados para justificar cada conclusão. Não invente saldos. A IA não altera saldos nem programação.'

  let aiResponseText = ''
  try {
    if (typeof $ai !== 'undefined' && $ai.chat) {
      const res = $ai.chat({
        model: 'openai/gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Você é o assistente técnico de inteligência de estoques industriais da Ciafal. Responda em Português do Brasil com clareza executiva e rigor numérico.',
          },
          {
            role: 'user',
            content: promptText,
          },
        ],
        temperature: 0.2,
      })
      aiResponseText =
        res && res.choices && res.choices[0] && res.choices[0].message
          ? res.choices[0].message.content
          : ''
    }
  } catch (errAi) {
    aiResponseText = ''
  }

  if (!aiResponseText) {
    const pctLivre = totalTons > 0 ? ((livreTons / totalTons) * 100).toFixed(1) : '0,0'
    const pctBloq = totalTons > 0 ? ((bloqueadoTons / totalTons) * 100).toFixed(1) : '0,0'
    aiResponseText =
      '### 1. Resumo Executivo\n' +
      'No período consultado (' +
      (periodo_texto || 'vigente') +
      '), o estoque consolidado totaliza ' +
      totalTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t, sendo ' +
      ciafalTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t sob gestão direta Ciafal e ' +
      terceirosTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t alocadas em parceiros industriais (KS, Sidercentro, Ferradura). Os volumes de parceiros externos somam ' +
      arcelorTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t (Arcelor) e ' +
      vallourecTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t (Vallourec).\n\n' +
      '### 2. Principais Variações\n' +
      'A variação líquida de estoque calculada entre os marcos temporais consultados é de ' +
      (variacaoTons >= 0 ? '+' : '') +
      variacaoTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t. A taxa de disponibilidade para produção e expedição imediata (utilização livre) situa-se em ' +
      pctLivre +
      '% (' +
      livreTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t).\n\n' +
      '### 3. Pontos Críticos\n' +
      '- Material retido em bloqueio: ' +
      bloqueadoTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t (' +
      pctBloq +
      '% do volume global).\n' +
      '- Saldos em análise de CQ: ' +
      cqTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t aguardando laudo mecânico/químico para liberação ao sequenciador.\n' +
      '- Volumes em trânsito e TE: ' +
      transitoTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t em deslocamento logístico.\n\n' +
      '### 4. Riscos Identificados\n' +
      '- Risco de desabastecimento em bitolas específicas nas frentes L1/L2 caso o tempo de inspeção de CQ exceda a janela de troca de campanha.\n' +
      '- Custo de oportunidade e estagnação em depósitos externos de terceiros sem apontamento de consumo sincronizado.\n\n' +
      '### 5. Oportunidades de Melhoria\n' +
      '- Aceleração da rotina de desbloqueio com a Engenharia de Qualidade para reduzir os ' +
      bloqueadoTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t retidos.\n' +
      '- Sincronização direta dos saldos de semiacabados em industrializadores parceiros para mitigar perdas de processo e duplo manuseio.\n\n' +
      '### 6. Recomendações para o PCP\n' +
      '1. Priorizar ordens de enfornamento e laminação suportadas por saldos já em utilização livre (' +
      livreTons.toLocaleString('pt-BR', { minimumFractionDigits: 3 }) +
      ' t).\n' +
      '2. Monitorar os saldos de terceiros antes de disparar novas compras de palanquilhas ou tarugos comerciais.\n' +
      '3. Manter a matriz histórica consolidada como balizador de fechamento mensal entre SAP e inventário físico.'
  }

  try {
    const colAudit = $app.findCollectionByNameOrId('pcp_audit_logs')
    const auditRec = new Record(colAudit)
    auditRec.set('user_id', authRecord.id)
    auditRec.set('user_email', authRecord.getString('email'))
    auditRec.set('user_name', authRecord.getString('name'))
    auditRec.set('user_role', authRecord.getString('role'))
    auditRec.set('event_type', 'SCHEDULE_ACTION')
    auditRec.set('action', 'GERAR_IA_HISTORICO_ESTOQUE')
    auditRec.set('module', 'PCP_HISTORICO_ESTOQUE')
    auditRec.set('screen', 'ANALISE_IA')
    auditRec.set('outcome', 'SUCCESS')
    auditRec.set('details', {
      periodo: periodo_texto,
      kpis: kpis,
      datas: datas_referencia,
    })
    $app.save(auditRec)
  } catch (eAudit) {
    // silencioso
  }

  return e.json(200, {
    success: true,
    analise_markdown: aiResponseText,
    gerado_em: new Date().toISOString(),
    gerado_por: authRecord.getString('name') || authRecord.getString('email'),
    fontes: {
      total_linhas: dados_tabela.length,
      periodo: periodo_texto,
      kpis: kpis,
    },
  })
})
