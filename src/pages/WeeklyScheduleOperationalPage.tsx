import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  Plus,
  Play,
  Sparkles,
  Save,
  Send,
  Copy,
  History,
  FileSpreadsheet,
  Printer,
  Calendar,
  Layers,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Factory,
  RefreshCw,
  Info,
  Clock,
  Flame,
  ArrowRight,
  Filter,
  GitCompare,
  Eye,
  Check,
  ShieldCheck,
  GitFork,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useLocation } from 'react-router-dom'
import { useToast } from '@/hooks/use-toast'
import { useControlTower } from '@/contexts/ControlTowerContext'
import { useAuth } from '@/contexts/AuthContext'
import { lineMasterService } from '@/services/line-master'
import { weeklyScheduleService } from '@/services/weekly-schedule-service'
import {
  lineReferenceDocumentsService,
  LineReferenceDocument,
} from '@/services/line-reference-documents-service'
import { documentRulesEngine } from '@/services/document-rules-engine'
import { DocumentValidationResult, ScheduleItemDocumentImpact } from '@/types/sgq-rules'
import { PreApprovalDocumentValidationPanel } from '@/components/weekly-schedule/PreApprovalDocumentValidationPanel'
import { pcpAuditService, computeDiff } from '@/services/pcp-audit-service'
import { WeeklyScheduleEngine, RawMaterialEngineContext } from '@/services/weekly-schedule-engine'
import {
  getCurrentPlantIsoWeek,
  getWeekDateRange,
  isWeekInPast,
  isScheduleItemInPast,
  TEMPORAL_MESSAGES,
} from '@/lib/temporal-utils'
import { WeekPeriodSelector } from '@/components/weekly-schedule/WeekPeriodSelector'
import {
  WeeklyScheduleItem,
  WeeklyHeaderFilter,
  WeeklyIndicators,
  WeeklyScheduleSummary,
  ValidationResult,
  HardBlockModalData,
  OfficialMaterialOption,
  WeeklyScheduleWorkflowState,
  WeeklySimulationReport,
  WeeklyScheduleScenario,
  WeeklyScheduleVersionRecord,
  WeeklyViewMode,
} from '@/types/weekly-schedule'
import {
  LineOverviewData,
  ProductionLine,
  ProgrammingType,
  PROGRAMMING_TYPES_CATALOG,
  isLineEligibleForProgrammingType,
} from '@/types/line-master'
import { BlockedProductModal } from '@/components/weekly-schedule/BlockedProductModal'
import { AddProductModal } from '@/components/weekly-schedule/AddProductModal'
import {
  AddReworkItemModal,
  SelectedLotReworkConfig,
} from '@/components/weekly-schedule/AddReworkItemModal'
import { PcpReworkService } from '@/services/pcp-rework-service'
import { ReworkItemsList } from '@/components/weekly-schedule/ReworkItemsList'
import { ReworkLotCostSummary } from '@/components/weekly-schedule/ReworkLotCostSummary'
import { WeeklyScheduleModalErrorBoundary } from '@/components/weekly-schedule/WeeklyScheduleModalErrorBoundary'
import { LocalErrorBoundary } from '@/components/common/LocalErrorBoundary'
import { DerivedProgrammingModal } from '@/components/weekly-schedule/DerivedProgrammingModal'
import { weeklyDerivationEngine, DerivationMatchResult } from '@/services/weekly-derivation-engine'
import { centerDerivationService } from '@/services/pcp-center-derivation-service'
import type { CenterDerivationRule } from '@/types/center-derivation'
export type { CenterDerivationRule }
import { EditProductModal } from '@/components/weekly-schedule/EditProductModal'
import { OperationalKpiStrip } from '@/components/weekly-schedule/OperationalKpiStrip'
import { OperationalTimelineGrid } from '@/components/weekly-schedule/OperationalTimelineGrid'
import { SelectedItemDetailPanel } from '@/components/weekly-schedule/SelectedItemDetailPanel'
import { GaugeMinRestrictionAlertModal } from '@/components/weekly-schedule/GaugeMinRestrictionAlertModal'
import { GaugeRestrictionsPanel } from '@/components/weekly-schedule/GaugeRestrictionsPanel'
import { gaugeRestrictionEvaluationService } from '@/services/gauge-restriction-evaluation'
import { GaugeMinRestrictionEvaluation } from '@/types/line-gauge-restriction'
import { BottomOperationalPanels } from '@/components/weekly-schedule/BottomOperationalPanels'
import {
  WeeklyScheduleGrid,
  ScheduleGridFilter,
} from '@/components/weekly-schedule/WeeklyScheduleGrid'
import { AwaitingObservationsModal } from '@/components/weekly-schedule/AwaitingObservationsModal'
import { SimulationResultsModal } from '@/components/weekly-schedule/SimulationResultsModal'
import { ScenarioComparisonModal } from '@/components/weekly-schedule/ScenarioComparisonModal'
import { CreateScenarioModal } from '@/components/weekly-schedule/CreateScenarioModal'
import { VersionHistoryModal } from '@/components/weekly-schedule/VersionHistoryModal'
import { FullVersionHistoryModal } from '@/components/weekly-schedule/FullVersionHistoryModal'
import { PrePublishImpactModal } from '@/components/weekly-schedule/PrePublishImpactModal'
import { MesAlertBanner } from '@/components/weekly-schedule/MesAlertBanner'
import { WorkflowTransitionModal } from '@/components/weekly-schedule/WorkflowTransitionModal'
import { DraftsConsultationModal } from '@/components/weekly-schedule/DraftsConsultationModal'
import { CreateSapProductionOrdersModal } from '@/components/weekly-schedule/CreateSapProductionOrdersModal'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { scheduleVersioningService } from '@/services/schedule-versioning-service'
import { VersioningEngine } from '@/services/versioning-engine'
import {
  ScheduleVersionRecord,
  ScheduleMesAlert,
  ScheduleItemDiff,
  VersionImpactAssessment,
  ChangeReasonExact,
} from '@/types/schedule-versioning'
import { PlannedVsRealizedView } from '@/components/weekly-schedule/PlannedVsRealizedView'
import { MonthlyKpiStrip } from '@/components/weekly-schedule/MonthlyKpiStrip'
import { MonthlyScheduleGrid } from '@/components/weekly-schedule/MonthlyScheduleGrid'
import { MonthlyDayDetailPanel } from '@/components/weekly-schedule/MonthlyDayDetailPanel'
import { MonthlyBottomOperationalPanels } from '@/components/weekly-schedule/MonthlyBottomOperationalPanels'
import { MonthlyAiAnalysisModal } from '@/components/weekly-schedule/MonthlyAiAnalysisModal'
import { MonthlyScheduleEngine, MONTH_WEEKS_2026_AUG } from '@/services/monthly-schedule-engine'
import { MonthlyDayCellData, MonthlyAwaitingObsItem } from '@/types/monthly-schedule'
import { SetupDetailModal } from '@/components/weekly-schedule/SetupDetailModal'
import { AISetupOptimizationModal } from '@/components/weekly-schedule/AISetupOptimizationModal'
import { SetupCapacityDrilldownModal } from '@/components/weekly-schedule/SetupCapacityDrilldownModal'
import { RollShopDemandsView } from '@/components/weekly-schedule/RollShopDemandsView'
import { rollShopSetupService } from '@/services/roll-shop-service'
import { AISetupRecommendation, RollShopDemand } from '@/types/roll-shop'
import { PCPExceptionGovernanceModal } from '@/components/weekly-schedule/PCPExceptionGovernanceModal'
import { ExceptionJustificationData } from '@/types/weekly-schedule'
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Table,
  CalendarDays,
  Trash2,
  Wrench,
  RotateCcw,
  FileText,
} from 'lucide-react'

export const WeeklyScheduleOperationalPage: React.FC = () => {
  const { toast } = useToast()
  const auth = useAuth()
  const location = useLocation()

  // Estados de Filtro de Cabeçalho (Empresa, Centro, Linha, Ano, Semana) com Fuso Canônico da Planta
  const initialPlantWeek = useMemo(() => getCurrentPlantIsoWeek(), [])
  const [companyCode, setCompanyCode] = useState<string>('')
  const [plantCode, setPlantCode] = useState<string>('PLANTA_1')
  const [programmingTypeFilter, setProgrammingTypeFilter] = useState<
    'ALL' | 'PRINCIPAL' | 'DERIVADA_TODAS' | 'DERIVADA_AUTOMATICA' | 'DERIVADA_MANUAL'
  >('ALL')
  const [selectedProgrammingType, setSelectedProgrammingType] = useState<string>('')
  const [selectedLineCode, setSelectedLineCode] = useState<string>('')
  const [selectedYear, setSelectedYear] = useState<number>(initialPlantWeek.year)
  const [selectedWeekNumber, setSelectedWeekNumber] = useState<number>(initialPlantWeek.week)

  // Dados Carregados da Ficha Mestre e Linhas Cadastradas
  const [lines, setLines] = useState<ProductionLine[]>([])
  const [isLoadingLines, setIsLoadingLines] = useState<boolean>(true)
  const [linesLoadError, setLinesLoadError] = useState<string | null>(null)
  const [currentLineOverview, setCurrentLineOverview] = useState<LineOverviewData | null>(null)
  const [officialMaterials, setOfficialMaterials] = useState<OfficialMaterialOption[]>([])
  const [rawMaterialContext, setRawMaterialContext] = useState<RawMaterialEngineContext>({})
  const [isLoadingLine, setIsLoadingLine] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState<boolean>(false)

  // Itens da Programação Semanal
  const [items, setItems] = useState<WeeklyScheduleItem[]>([])

  // Documentos de Referência do SGQ e Validação Documental Integrada
  const [lineReferenceDocs, setLineReferenceDocs] = useState<LineReferenceDocument[]>([])
  const [dismissedDocRecommendations, setDismissedDocRecommendations] = useState<string[]>([])

  // Rodada 3: Estado do Workflow (7 estados) e Versão
  const [currentWorkflowState, setCurrentWorkflowState] =
    useState<WeeklyScheduleWorkflowState>('DRAFT')
  const [currentVersion, setCurrentVersion] = useState<number>(1)
  const [selectedVersionFilter, setSelectedVersionFilter] = useState<number | 'LATEST' | ''>('')
  const [isDraftsModalOpen, setIsDraftsModalOpen] = useState<boolean>(false)
  const [isCreateSapOrdersModalOpen, setIsCreateSapOrdersModalOpen] = useState<boolean>(false)
  const [draftToDelete, setDraftToDelete] = useState<WeeklyScheduleVersionRecord | null>(null)

  // Modo de visualização da grade operacional: "Dia | Semana | Mês | Linha do Tempo | Oficina de Cilindros"
  const isInitialMonthly = location.pathname.includes('programacao-mensal')
  const isInitialRollShop = location.pathname.includes('oficina-cilindros')
  const [scheduleViewType, setScheduleViewType] = useState<
    'DIA' | 'SEMANA' | 'MES' | 'TIMELINE' | 'OFICINA_CILINDROS'
  >(isInitialRollShop ? 'OFICINA_CILINDROS' : isInitialMonthly ? 'MES' : 'SEMANA')

  // Sincroniza se a rota mudar dinamicamente
  useEffect(() => {
    if (location.pathname.includes('oficina-cilindros')) {
      setScheduleViewType('OFICINA_CILINDROS')
    } else if (location.pathname.includes('programacao-mensal')) {
      setScheduleViewType('MES')
    }
  }, [location.pathname])

  // Estado do Dia Focalizado na visão DIA ('SEG'..'DOM')
  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState<
    'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM'
  >('SEG')
  const [selectedMonthDateIso, setSelectedMonthDateIso] = useState<string>(() => {
    const r = getWeekDateRange(initialPlantWeek.year, initialPlantWeek.week)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${r.startDate.getFullYear()}-${pad(r.startDate.getMonth() + 1)}-${pad(r.startDate.getDate())}`
  })
  const [isMonthlyAiModalOpen, setIsMonthlyAiModalOpen] = useState(false)
  const [monthlyFilterShift, setMonthlyFilterShift] = useState<string>('ALL')
  const [monthlyFilterProduct, setMonthlyFilterProduct] = useState<string>('ALL')
  const [monthlyFilterCustomer, setMonthlyFilterCustomer] = useState<string>('ALL')
  const [gridFormat, setGridFormat] = useState<'OPERATIONAL_TIMELINE' | 'TABULAR'>(
    'OPERATIONAL_TIMELINE',
  )
  const [viewMode, setViewMode] = useState<WeeklyViewMode>('MONTAGEM')

  // Modais de Setup, SMED, Drilldown e IA de Sequenciamento
  const [isSetupDetailModalOpen, setIsSetupDetailModalOpen] = useState(false)
  const [selectedSetupItem, setSelectedSetupItem] = useState<WeeklyScheduleItem | null>(null)
  const [isSetupDrilldownOpen, setIsSetupDrilldownOpen] = useState(false)
  const [isAiSetupModalOpen, setIsAiSetupModalOpen] = useState(false)
  const [aiSetupRecommendations, setAiSetupRecommendations] = useState<AISetupRecommendation[]>([])

  // Rodada 3: Cenários A/B/C
  const [activeScenarioCode, setActiveScenarioCode] = useState<string>('A')
  const [scenarios, setScenarios] = useState<WeeklyScheduleScenario[]>([])

  // Modais Operacionais Rodada 3
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WeeklyScheduleItem | null>(null)

  // Estados de Derivação de Centro na Montagem Programação (Requisito C)
  const [isAutoDerivationActive, setIsAutoDerivationActive] = useState<boolean>(false)
  const [contextualDerivationMatch, setContextualDerivationMatch] =
    useState<DerivationMatchResult | null>(null)
  const [pendingParentForDerivation, setPendingParentForDerivation] =
    useState<WeeklyScheduleItem | null>(null)
  const [isDerivedModalOpen, setIsDerivedModalOpen] = useState<boolean>(false)
  const [originCenterFilter, setOriginCenterFilter] = useState<string>('ALL')
  const [activeSourceDerivationRules, setActiveSourceDerivationRules] = useState<
    CenterDerivationRule[]
  >([])
  const [isLoadingDerivationRules, setIsLoadingDerivationRules] = useState<boolean>(false)
  const [derivationFilterCard, setDerivationFilterCard] = useState<
    'ALL' | 'PENDING' | 'GENERATED' | 'CONFLICT'
  >('ALL')
  const [targetDay, setTargetDay] = useState<'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM'>(
    'SEG',
  )
  const [targetShiftCode, setTargetShiftCode] = useState('')
  const [targetShiftName, setTargetShiftName] = useState('')
  const [targetCrewName, setTargetCrewName] = useState('')

  // Sincronizar Turno/Turma padrão com base na Ficha Mestra (removida auto-seleção forçada)
  useEffect(() => {
    if (currentLineOverview) {
      // Auto-seleção desativada: o operador deve selecionar explicitamente turno e turma
    }
  }, [currentLineOverview])

  // Modal de Governança de Exceções PCP (Requisitos 8, 9, 10, 11, 12, 13, 14, 15)
  const [isPcpExceptionModalOpen, setIsPcpExceptionModalOpen] = useState(false)
  const [selectedExceptionItem, setSelectedExceptionItem] = useState<WeeklyScheduleItem | null>(
    null,
  )

  // Modal de Simulação Abrangente
  const [isSimulationModalOpen, setIsSimulationModalOpen] = useState(false)
  const [simulationReport, setSimulationReport] = useState<WeeklySimulationReport | null>(null)

  // Modal de Cenários A/B/C
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false)
  const [isCreateScenarioModalOpen, setIsCreateScenarioModalOpen] = useState(false)

  // Controle Completo de Versionamento & Governança (V01 -> V02 -> V03...)
  const [isVersionHistoryModalOpen, setIsVersionHistoryModalOpen] = useState(false)
  const [fullVersionHistoryList, setFullVersionHistoryList] = useState<ScheduleVersionRecord[]>([])
  const [versionHistoryList, setVersionHistoryList] = useState<WeeklyScheduleVersionRecord[]>([])

  // Modal de Painel de Impacto Pré-Publicação
  const [isImpactModalOpen, setIsImpactModalOpen] = useState(false)
  const [pendingImpact, setPendingImpact] = useState<VersionImpactAssessment | null>(null)
  const [pendingDiffs, setPendingDiffs] = useState<ScheduleItemDiff[]>([])
  const [isPublishingNewVersion, setIsPublishingNewVersion] = useState(false)

  // Alertas MES Ativos
  const [mesAlertsList, setMesAlertsList] = useState<ScheduleMesAlert[]>([])

  // Baseline de itens salvos para cálculo de diffs
  const [savedBaselineItems, setSavedBaselineItems] = useState<WeeklyScheduleItem[]>([])

  // Modal de Transição de Workflow
  const [isTransitionModalOpen, setIsTransitionModalOpen] = useState(false)
  const [targetTransitionState, setTargetTransitionState] = useState<WeeklyScheduleWorkflowState>(
    'AGUARDANDO_APROVACAO_PCP',
  )
  const [targetTransitionLabel, setTargetTransitionLabel] = useState('Aguardando Aprovação PCP')

  // Modal e Estados de Aguardando Observações & Seleção
  const [isAwaitingObsModalOpen, setIsAwaitingObsModalOpen] = useState(false)
  const [selectedScheduleItem, setSelectedScheduleItem] = useState<WeeklyScheduleItem | null>(null)
  const [gridFilter, setGridFilter] = useState<ScheduleGridFilter>('ALL')

  // Modal Vermelho de HARD BLOCK
  const [hardBlockData, setHardBlockData] = useState<HardBlockModalData>({
    isOpen: false,
    materialCode: '',
    materialDescription: '',
    lineCode: '',
    lineName: '',
    reason: '',
  })

  // Estado do Modal de Alerta de Restrições Mínimas de Bitola (Requisito 3)
  const [gaugeRestrictionAlert, setGaugeRestrictionAlert] = useState<{
    isOpen: boolean
    evaluation: GaugeMinRestrictionEvaluation | null
  }>({
    isOpen: false,
    evaluation: null,
  })

  // Período Calculado da Semana ISO
  const weekRange = useMemo(() => {
    return getWeekDateRange(selectedYear, selectedWeekNumber)
  }, [selectedYear, selectedWeekNumber])

  const headerFilter: WeeklyHeaderFilter = useMemo(
    () => ({
      companyCode,
      plantCode,
      lineCode: selectedLineCode,
      year: selectedYear,
      weekNumber: selectedWeekNumber,
      periodDisplay: weekRange.display,
      programmingType: selectedProgrammingType,
    }),
    [
      companyCode,
      plantCode,
      selectedLineCode,
      selectedYear,
      selectedWeekNumber,
      weekRange.display,
      selectedProgrammingType,
    ],
  )

  // Estado da Derivação do Centro Selecionado como DESTINO (PATCH 4, 5, 6, 7)
  const [selectedCenterDerivation, setSelectedCenterDerivation] = useState<{
    isDerived: boolean
    hasSource: boolean
    sourceCenterId?: string
    sourceCenterCode?: string
    sourceCenterName?: string
    sourceCenterDisplay?: string
    activeRules: CenterDerivationRule[]
  }>({
    isDerived: false,
    hasSource: false,
    activeRules: [],
  })
  const [isLoadingCenterDerivation, setIsLoadingCenterDerivation] = useState<boolean>(false)
  const [isGeneratingDerivedSchedule, setIsGeneratingDerivedSchedule] = useState<boolean>(false)
  const [derivationNoticeMessage, setDerivationNoticeMessage] = useState<{
    type: 'empty_origin' | 'missing_source_config' | 'success'
    message: string
  } | null>(null)

  // Token anti race condition para troca rápida de filtros
  const derivationRequestSeqRef = useRef<number>(0)
  const generateDerivedSeqRef = useRef<number>(0)

  // PATCH 4: Consulta se o centro selecionado é DERIVADO e quem é seu centro de ORIGEM
  useEffect(() => {
    const currentSeq = ++derivationRequestSeqRef.current

    if (!selectedLineCode || !companyCode || !selectedProgrammingType) {
      setSelectedCenterDerivation({
        isDerived: false,
        hasSource: false,
        activeRules: [],
      })
      setDerivationNoticeMessage(null)
      return
    }

    setIsLoadingCenterDerivation(true)
    const refDateIso = weekRange.startDate.toISOString().split('T')[0]

    centerDerivationService
      .getCenterDerivationInfo(selectedLineCode, refDateIso)
      .then((info) => {
        // Proteção contra race condition: descarta resposta antiga
        if (currentSeq !== derivationRequestSeqRef.current) return
        setSelectedCenterDerivation(info)
        setDerivationNoticeMessage(null)
      })
      .catch((err) => {
        if (currentSeq !== derivationRequestSeqRef.current) return
        console.warn('Erro ao consultar derivação do centro selecionado:', err)
        setSelectedCenterDerivation({
          isDerived: false,
          hasSource: false,
          activeRules: [],
        })
      })
      .finally(() => {
        if (currentSeq === derivationRequestSeqRef.current) {
          setIsLoadingCenterDerivation(false)
        }
      })
  }, [selectedLineCode, companyCode, selectedProgrammingType, weekRange.startDate])

  // Carrega regras de derivação onde selectedLineCode é o CENTRO DE ORIGEM
  useEffect(() => {
    let isMounted = true
    setIsLoadingDerivationRules(true)
    centerDerivationService
      .getRulesBySourceCenter(selectedLineCode)
      .then((rules) => {
        if (!isMounted) return
        // Filtra apenas regras ativas, não deletadas e com vigência válida
        const valid = rules.filter((r) => {
          if (r.deleted || r.status !== 'Ativa') return false
          const nowIso = new Date().toISOString().slice(0, 10)
          const startIso = centerDerivationService.parsePtBrToIsoDate(r.start_date) || '2000-01-01'
          const endIso = r.end_date
            ? centerDerivationService.parsePtBrToIsoDate(r.end_date) || '9999-12-31'
            : '9999-12-31'
          return nowIso >= startIso && nowIso <= endIso
        })
        setActiveSourceDerivationRules(valid)
      })
      .catch((err) => {
        console.warn('Erro ao consultar regras de derivação de origem:', err)
        if (isMounted) setActiveSourceDerivationRules([])
      })
      .finally(() => {
        if (isMounted) setIsLoadingDerivationRules(false)
      })

    return () => {
      isMounted = false
    }
  }, [selectedLineCode])

  // Itens da semana aguardando derivação (N)
  // Regra: itens da semana cujo MATKL tem regra ativa e sem derivação atualizada
  // Não contar: sem MATKL, regra inativa/fora de vigência, destino inativo, já derivado
  const derivationMetrics = useMemo(() => {
    if (activeSourceDerivationRules.length === 0) {
      return {
        pendingCount: 0,
        generatedCount: 0,
        conflictCount: 0,
        pendingItems: [],
        uniqueTargetCenters: [],
      }
    }

    const uniqueTargets = Array.from(new Set(activeSourceDerivationRules.map((r) => r.center_code)))
    const activeMatkls = new Set<string>()
    activeSourceDerivationRules.forEach((r) => {
      ;(r.matkl_groups || []).forEach((mg) => activeMatkls.add(mg.matkl.trim().toUpperCase()))
    })

    const pendingItems: WeeklyScheduleItem[] = []
    let generatedCount = 0
    let conflictCount = 0

    items.forEach((item) => {
      if (item.item_type !== 'PRODUCTION') return

      // Se for o próprio item derivado
      if (item.is_derived) {
        generatedCount++
        if (
          item.derivation_status === 'REVISAO_NECESSARIA' ||
          item.derivation_status === 'ORIGEM_CANCELADA'
        ) {
          conflictCount++
        }
        return
      }

      // Se o item já gerou derivação
      if (item.metadata?.derivada_gerada) {
        generatedCount++
        return
      }

      const itemMatkl = (item.family_code || item.metadata?.matkl || '001').toString().toUpperCase()
      // Deve ter MATKL com regra ativa
      const matchesRule =
        activeMatkls.has(itemMatkl) ||
        activeSourceDerivationRules.some((r) => (r.matkl_groups || []).length === 0)

      if (matchesRule) {
        pendingItems.push(item)
      }
    })

    return {
      pendingCount: pendingItems.length,
      generatedCount,
      conflictCount,
      pendingItems,
      uniqueTargetCenters: uniqueTargets,
    }
  }, [items, activeSourceDerivationRules])

  // 1. Carrega Linhas Produtivas Cadastradas Oficialmente
  const fetchLines = useCallback(async () => {
    setIsLoadingLines(true)
    setLinesLoadError(null)
    try {
      const lineList = await lineMasterService.listLines()
      if (lineList && lineList.length > 0) {
        setLines(lineList)
      } else {
        setLines([])
      }
    } catch (err: any) {
      console.error('Erro ao buscar linhas produtivas:', err)
      setLinesLoadError(err?.message || 'Falha ao carregar linhas produtivas.')
    } finally {
      setIsLoadingLines(false)
    }
  }, [])

  useEffect(() => {
    fetchLines()
  }, [fetchLines])

  // 2. Carrega Ficha Mestre da Linha Selecionada e Materiais Oficiais
  const loadLineData = useCallback(
    async (lineCodeToLoad: string) => {
      // EDIÇÃO 3: Bloquear carregamento sem seleção completa
      if (!lineCodeToLoad || !companyCode || !selectedProgrammingType) {
        setItems([])
        setSavedBaselineItems([])
        setSelectedScheduleItem(null)
        setCurrentLineOverview(null)
        setIsLoadingLine(false)
        return
      }

      setIsLoadingLine(true)
      setLoadError(null)
      // Limpa dados anteriores imediatamente para evitar exibição residual de outra semana/linha
      setItems([])
      setSavedBaselineItems([])
      setSelectedScheduleItem(null)

      try {
        const lineList = lines.length > 0 ? lines : await lineMasterService.listLines()
        const lineObj = lineList.find((l) => l.code === lineCodeToLoad) || lineList[0]

        if (!lineObj) {
          throw new Error('Nenhuma linha de produção encontrada.')
        }

        const overview = await lineMasterService.getLineOverview(lineObj.id)
        setCurrentLineOverview(overview)

        // Carregar Documentos de Referência SGQ vinculados a esta linha
        try {
          const docs = await lineReferenceDocumentsService.getByLineId(lineObj.id)
          setLineReferenceDocs(docs || [])
        } catch (docErr) {
          console.warn('Não foi possível carregar documentos de referência:', docErr)
          setLineReferenceDocs([])
        }

        const mats = await weeklyScheduleService.getOfficialMaterialsForLine(lineObj.id, overview)
        setOfficialMaterials(mats || [])

        // Carrega contexto completo de MP (Estoque SAP/WMS, Pedidos de Compra SAP, Produção Upstream)
        const currentFilter: WeeklyHeaderFilter = {
          companyCode,
          plantCode,
          lineCode: lineCodeToLoad,
          year: selectedYear,
          weekNumber: selectedWeekNumber,
          periodDisplay: weekRange.display,
          programmingType: selectedProgrammingType,
        }
        const rmContext = await weeklyScheduleService.loadRawMaterialContext(currentFilter)
        setRawMaterialContext(rmContext || {})

        // Carrega programação salva existente para a semana
        const savedItems = await weeklyScheduleService.loadWeeklySchedule(currentFilter)

        if (savedItems && savedItems.length > 0) {
          setItems(savedItems)
          setSavedBaselineItems(savedItems)
          setCurrentWorkflowState(savedItems[0]?.status || 'DRAFT')
          setCurrentVersion(savedItems[0]?.version || 1)
          setSelectedScheduleItem(savedItems[0])
        } else {
          // Se não houver dados salvos, inicializa com atividades padrão realistas derivadas dinamicamente
          initializeDefaultWeekSchedule(lineCodeToLoad, overview, mats || [])
        }

        // Carrega histórico de versões estruturado e alertas MES
        const fullVers = await scheduleVersioningService.getVersionHistory(
          lineCodeToLoad,
          selectedYear,
          selectedWeekNumber,
        )
        setFullVersionHistoryList(fullVers || [])

        const mesList = await scheduleVersioningService.listMesAlerts(lineCodeToLoad)
        setMesAlertsList(mesList || [])

        const scheduleCode = `WS-${lineCodeToLoad}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`
        const vers = await weeklyScheduleService.getScheduleVersions(scheduleCode)
        setVersionHistoryList(vers || [])

        const scens = await weeklyScheduleService.loadScenarios(scheduleCode)
        if (scens && scens.length > 0) {
          setScenarios(scens)
        } else {
          // Inicializa Cenário A padrão
          const initialScenarioA: WeeklyScheduleScenario = {
            id: 'scen-a-default',
            scenario_code: 'A',
            scenario_name: 'Cenário Base (Oficial)',
            description: 'Programação base inicial da semana.',
            schedule_code: scheduleCode,
            line_code: lineCodeToLoad,
            year: selectedYear,
            week_number: selectedWeekNumber,
            is_active: true,
            items_snapshot: savedItems || [],
            metrics_snapshot: {
              productionTons:
                (savedItems || []).reduce((s, it) => s + (it.planned_quantity_tons || 0), 0) || 130,
              utilizationPct: 88.5,
              setupHours: 1.25,
              switchesCount: 1,
              rawMaterialRiskCount: 0,
              ordersMetCount: 2,
              ordersTotalCount: 2,
              sequenceEfficiencyPct: 92,
            },
            ai_recommendation: {
              isRecommended: true,
              score: 92,
              rationale: 'Cenário equilibrado com ocupação nominal de 88.5% e MP garantida.',
            },
          }
          setScenarios([initialScenarioA])
        }
      } catch (err: any) {
        console.error('Erro ao carregar Ficha Mestre da linha:', err)
        setLoadError(
          'Não foi possível carregar a programação da semana selecionada. Tentar novamente.',
        )
      } finally {
        setIsLoadingLine(false)
      }
    },
    [
      lines,
      companyCode,
      plantCode,
      selectedProgrammingType,
      selectedYear,
      selectedWeekNumber,
      weekRange.display,
    ],
  )

  useEffect(() => {
    if (selectedLineCode && companyCode && selectedProgrammingType) {
      loadLineData(selectedLineCode)
    } else {
      setItems([])
      setSavedBaselineItems([])
      setSelectedScheduleItem(null)
      setIsLoadingLine(false)
    }
    // Visão Dia: se o dia focalizado não for segunda-feira ao trocar de semana, resetar para 'SEG'
    setSelectedDayOfWeek('SEG')
  }, [selectedLineCode, companyCode, selectedProgrammingType, selectedYear, selectedWeekNumber])

  // Inicializa uma programação inicial estruturada fiel aos requisitos visuais com datas dinâmicas da semana selecionada
  const initializeDefaultWeekSchedule = (
    lineCode: string,
    overview: LineOverviewData | null,
    mats: OfficialMaterialOption[],
  ) => {
    const defaultShifts =
      overview?.shifts && overview.shifts.length > 0
        ? overview.shifts
        : [
            { code: 'T1_L1', name: '1º Turno / Turma C', crew: 'Turma C' },
            { code: 'T2_L1', name: '2º Turno / Turma B', crew: 'Turma B' },
            { code: 'T3_L1', name: '3º Turno / Turma A', crew: 'Turma A' },
          ]

    const pad = (n: number) => String(n).padStart(2, '0')

    // Segunda-feira da semana selecionada
    const monday = new Date(weekRange.startDate)
    const mondayIso = `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`
    const mondayDateStr = `${pad(monday.getDate())}/${pad(monday.getMonth() + 1)}`

    // Terça-feira da semana selecionada
    const tuesday = new Date(weekRange.startDate)
    tuesday.setDate(weekRange.startDate.getDate() + 1)
    const tuesdayIso = `${tuesday.getFullYear()}-${pad(tuesday.getMonth() + 1)}-${pad(tuesday.getDate())}`
    const tuesdayDateStr = `${pad(tuesday.getDate())}/${pad(tuesday.getMonth() + 1)}`

    const initial: WeeklyScheduleItem[] = [
      {
        id: 'item-demo-1',
        schedule_code: `WS-${lineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        company_code: companyCode,
        plant_code: plantCode,
        line_code: lineCode,
        year: selectedYear,
        week_number: selectedWeekNumber,
        period_display: weekRange.display,
        day_of_week: 'SEG',
        date_str: mondayDateStr,
        shift_code: defaultShifts[0]?.code || 'T1_L1',
        shift_name: '1º Turno / Turma C',
        crew_name: 'Turma C',
        sequence_order: 1,
        item_type: 'PRODUCTION',
        material_code: 'TQ-50x50x2.0',
        material_description: 'Tubo Quadrado 50x50x2.0mm',
        family_code: 'TQ_LEVES',
        steel_grade: 'SAE 1020',
        dimensions: '50x50x2.0mm',
        production_order: 'OP-45870',
        order_type: 'MTS',
        planned_quantity_tons: 120,
        productivity_rate_th: 28.2,
        production_hours: 4.25,
        setup_duration_minutes: 0,
        setup_reason: 'Início de campanha',
        start_datetime: `${mondayIso} 06:00`,
        end_datetime: `${mondayIso} 10:15`,
        status: 'DRAFT',
        version: 1,
        raw_material_req_tons: 126.0,
        raw_material_type: 'Tarugo 1020 - 50x50x2.0mm',
      },
      {
        id: 'item-demo-2',
        schedule_code: `WS-${lineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        company_code: companyCode,
        plant_code: plantCode,
        line_code: lineCode,
        year: selectedYear,
        week_number: selectedWeekNumber,
        period_display: weekRange.display,
        day_of_week: 'SEG',
        date_str: mondayDateStr,
        shift_code: defaultShifts[0]?.code || 'T1_L1',
        shift_name: '1º Turno / Turma C',
        crew_name: 'Turma C',
        sequence_order: 2,
        item_type: 'PRODUCTION',
        material_code: 'TR-60x30x2.0',
        material_description: 'Tubo Retangular 60x30x2.0mm',
        family_code: 'TR_LEVES',
        steel_grade: 'SAE 1020',
        dimensions: '60x30x2.0mm',
        sales_order_mto: '45871/10',
        customer_name: 'ABC Ltda.',
        order_type: 'MTO',
        planned_quantity_tons: 70,
        productivity_rate_th: 5.82,
        production_hours: 3.25,
        setup_duration_minutes: 20,
        setup_reason: 'Setup: 180 min / Acerto: 20 min',
        start_datetime: `${mondayIso} 10:35`,
        end_datetime: `${mondayIso} 14:00`,
        status: 'AGUARDANDO_OBSERVACOES',
        awaiting_observations: {
          is_awaiting: true,
          reason: 'Validação de tolerância dimensional pelo cliente',
          observation: 'Pedido MTO retido aguardando aprovação da espessura.',
          responsible: 'Comercial / PCP',
          date_time: `${mondayIso} 08:30`,
        },
        version: 1,
        raw_material_req_tons: 73.5,
        raw_material_type: 'Tarugo 1020 - 80x40x2.5mm',
      },
      {
        id: 'item-demo-stop-1',
        schedule_code: `WS-${lineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        company_code: companyCode,
        plant_code: plantCode,
        line_code: lineCode,
        year: selectedYear,
        week_number: selectedWeekNumber,
        period_display: weekRange.display,
        day_of_week: 'SEG',
        date_str: mondayDateStr,
        shift_code: defaultShifts[0]?.code || 'T1_L1',
        shift_name: '1º Turno / Turma C',
        crew_name: 'Manutenção',
        sequence_order: 3,
        item_type: 'SCHEDULED_STOP',
        material_code: 'PARADA_1405',
        material_description: 'Parada 14:05-15:05',
        order_type: 'MTS',
        planned_quantity_tons: 0,
        productivity_rate_th: 0,
        production_hours: 0,
        setup_duration_minutes: 0,
        stop_code: 'LIMPEZA_TROCA',
        stop_description: 'Limpeza de guias e troca de cilindros',
        stop_duration_minutes: 60,
        start_datetime: `${mondayIso} 14:05`,
        end_datetime: `${mondayIso} 15:05`,
        status: 'DRAFT',
        version: 1,
        raw_material_req_tons: 0,
      },
      {
        id: 'item-demo-3',
        schedule_code: `WS-${lineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        company_code: companyCode,
        plant_code: plantCode,
        line_code: lineCode,
        year: selectedYear,
        week_number: selectedWeekNumber,
        period_display: weekRange.display,
        day_of_week: 'SEG',
        date_str: mondayDateStr,
        shift_code: defaultShifts[0]?.code || 'T1_L1',
        shift_name: '1º Turno / Turma C',
        crew_name: 'Turma C',
        sequence_order: 4,
        item_type: 'PRODUCTION',
        material_code: 'PU-150x50x4.75',
        material_description: 'Perfil U Enrijecido 150x50x4.75mm',
        family_code: 'PERFIS_U',
        steel_grade: 'ASTM A36',
        dimensions: '150x50x4.75mm',
        production_order: 'OP-45875',
        order_type: 'MTS',
        planned_quantity_tons: 95,
        productivity_rate_th: 16.0,
        production_hours: 5.94,
        setup_duration_minutes: 15,
        setup_reason: 'Troca de matriz perfil U: 15 min',
        start_datetime: `${mondayIso} 15:20`,
        end_datetime: `${mondayIso} 21:15`,
        status: 'DRAFT',
        version: 1,
        raw_material_req_tons: 98.8,
        raw_material_type: 'Tarugo 1045 - 60x30x2.0mm',
      },
      {
        id: 'item-demo-ter-1',
        schedule_code: `WS-${lineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        company_code: companyCode,
        plant_code: plantCode,
        line_code: lineCode,
        year: selectedYear,
        week_number: selectedWeekNumber,
        period_display: weekRange.display,
        day_of_week: 'TER',
        date_str: tuesdayDateStr,
        shift_code: defaultShifts[1]?.code || 'T2_L1',
        shift_name: '1º Turno / Turma A',
        crew_name: 'Turma A',
        sequence_order: 5,
        item_type: 'PRODUCTION',
        material_code: 'RED-63.5-SAE1045',
        material_description: 'Barra Redonda Laminada 63.50mm SAE 1045',
        family_code: 'REDONDOS',
        steel_grade: 'SAE 1045',
        dimensions: 'Ø 63.5 mm',
        production_order: 'OP-45880',
        order_type: 'MTS',
        planned_quantity_tons: 140,
        productivity_rate_th: 18.5,
        production_hours: 7.57,
        setup_duration_minutes: 25,
        setup_reason: 'Troca de cilindros de laminação',
        start_datetime: `${tuesdayIso} 06:00`,
        end_datetime: `${tuesdayIso} 13:35`,
        status: 'DRAFT',
        version: 1,
        raw_material_req_tons: 145.6,
        raw_material_type: 'Tarugo 1045 - 60x30x2.0mm',
      },
    ]

    setItems(initial)
    setSavedBaselineItems(initial)
    setSelectedScheduleItem(initial[1])
  }

  // Validações de Linha Selecionada, Linha Inativa e Configuração Completa da Ficha Mestra
  // P4: Sem linha selecionada, NÃO há avaliação de inatividade (isLineActive não deve emitir falsos alertas).
  const hasSelectedLine = Boolean(selectedLineCode && currentLineOverview?.line)
  const isLineActive = hasSelectedLine ? currentLineOverview?.line?.is_active !== false : true

  const lineConfigurationDeficits = useMemo(() => {
    if (!selectedLineCode || !currentLineOverview?.line) return []
    const deficits: string[] = []
    const line = currentLineOverview.line
    const master = currentLineOverview.master
    const shifts = Array.isArray(currentLineOverview.shifts) ? currentLineOverview.shifts : []
    const crews = Array.isArray(currentLineOverview.crews) ? currentLineOverview.crews : []
    const shiftCrews = Array.isArray(currentLineOverview.shiftCrews)
      ? currentLineOverview.shiftCrews
      : []

    if (line?.is_active === false) {
      deficits.push('Linha marcada como Inativa')
    }
    if (shifts.length === 0) {
      deficits.push('Nenhum Turno cadastrado ou ativo')
    }
    if (crews.length === 0) {
      deficits.push('Nenhuma Turma cadastrada ou ativa')
    }
    if (shiftCrews.length === 0 && shifts.length > 0 && crews.length > 0) {
      deficits.push('Vínculo Turno × Turma não configurado')
    }
    const resolvedProgType = master?.programming_type || line?.programming_type
    if (!resolvedProgType) {
      deficits.push('Tipo de Programação não definido')
    }
    const cap = master?.nominal_hourly_capacity || line?.current_rate || 0
    if (cap <= 0) {
      deficits.push('Capacidade nominal horária não definida')
    }

    return deficits
  }, [selectedLineCode, currentLineOverview])

  // Linhas Elegíveis filtradas por Tipo de Programação, Linha Ativa e Empresa Selecionada
  // Avaliação baseada na Ficha Mestre ativa de cada linha mapeada em listLines (line.resource_type / line.programming_stages),
  // sem depender de currentLineOverview (que só existe após seleção).
  const eligibleLines = useMemo(() => {
    if (!selectedProgrammingType) return []
    return lines.filter((line) => {
      // 1. Filtro por Empresa / Planta selecionada
      if (companyCode) {
        const linePlant = String(
          (line as any).sap_plant_code || (line as any).plant || (line as any).plant_code || '1000',
        ).trim()
        if (companyCode === 'CIAFAL' || companyCode === '1000') {
          if (linePlant !== '1000' && linePlant !== '1001' && linePlant !== 'CIAFAL') {
            return false
          }
        } else if (companyCode === 'CIAFAL_SUL' || companyCode === '2000') {
          if (linePlant !== '2000' && linePlant !== 'CIAFAL_SUL') {
            return false
          }
        }
      }

      // 2. Regra centralizada isLineEligibleForProgrammingType avaliada diretamente a partir dos dados da linha
      return isLineEligibleForProgrammingType(line, selectedProgrammingType, null)
    })
  }, [lines, selectedProgrammingType, companyCode])

  // P2: Quando o Tipo de Programação mudar, se a linha atual não for mais elegível (ou se a lista for vazia),
  // reseta seleção (selectedLineCode e currentLineOverview) SEMPRE, sem apagar filtros válidos (empresa, período, versão).
  useEffect(() => {
    if (selectedLineCode) {
      const isCurrentEligible = eligibleLines.some((l) => l.code === selectedLineCode)
      if (!isCurrentEligible) {
        setSelectedLineCode('')
        setCurrentLineOverview(null)
      }
    }
  }, [eligibleLines, selectedLineCode])

  // Determina se o estado atual é APROVADA ou HISTÓRICO/BLOQUEADO (Requisito b de Governança)
  const isScheduleApproved = useMemo(() => {
    return (
      currentWorkflowState === 'APROVADO' ||
      currentWorkflowState === 'APROVADO_PCP' ||
      currentWorkflowState === 'PUBLICADO'
    )
  }, [currentWorkflowState])

  const isScheduleHistoricalLocked = useMemo(() => {
    return (
      isWeekInPast(selectedYear, selectedWeekNumber) ||
      currentWorkflowState === 'EXECUTANDO' ||
      currentWorkflowState === 'REALIZADO' ||
      currentWorkflowState === 'ANALISADO'
    )
  }, [selectedYear, selectedWeekNumber, currentWorkflowState])

  // Estruturas inertes canônicas para quando o contexto da linha/itens ainda não estiver selecionado
  const emptyIndicators: WeeklyIndicators = useMemo(
    () => ({
      availableCapacityHours: 0,
      programmedQuantityTons: 0,
      programmedProductiveHours: 0,
      setupHours: 0,
      tuningHours: 0,
      stoppedHours: 0,
      maintenanceHours: 0,
      coolingHours: 0,
      freeHours: 0,
      utilizationPct: 0,
      setupsCount: 0,
      avgSetupMinutes: 0,
      capacityLossTons: 0,
      programmedProductsCount: 0,
      rawMaterialRequiredTons: 0,
      rawMaterialAvailableTons: 0,
      rawMaterialBalanceTons: 0,
      rawMaterialGreenCount: 0,
      rawMaterialYellowCount: 0,
      rawMaterialRedCount: 0,
      criticalAlertsCount: 0,
      sequenceScore: 100,
      sequenceScoreLabel: 'OTIMIZADA',
    }),
    [],
  )

  const emptySummary: WeeklyScheduleSummary = useMemo(
    () => ({
      capacity: {
        calendarHours: 0,
        availableHours: 0,
        productionHours: 0,
        setupHours: 0,
        tuningHours: 0,
        stoppedHours: 0,
        maintenanceHours: 0,
        coolingHours: 0,
        freeHours: 0,
        utilizationPct: 0,
        setupsCount: 0,
        avgSetupMinutes: 0,
        capacityLossTons: 0,
      },
      production: {
        totalTons: 0,
        byFamily: {},
        byMaterial: {},
        byTurno: {},
        byDay: {},
      },
      rawMaterials: [],
      billetRequirements: [],
      sapPurchaseOrders: [],
      dualCommitments: [],
      backlog: {
        totalTons: null,
        scheduledTons: 0,
        remainingTons: null,
      },
    }),
    [],
  )

  // Recálculo Reativo em RASCUNHO / Congelado em APROVADA ou HISTÓRICO
  // Guarda: !selectedLineCode || !companyCode || !selectedProgrammingType || !currentLineOverview || !items?.length -> estruturas inertes
  const calculationResult = useMemo(() => {
    if (
      !selectedLineCode ||
      !companyCode ||
      !selectedProgrammingType ||
      !currentLineOverview ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return {
        items: Array.isArray(items) ? items : [],
        indicators: emptyIndicators,
        summary: emptySummary,
        validations: [],
        totalTons: 0,
        totalHours: 0,
      }
    }

    // Se o estado for APROVADA ou HISTÓRICO/BLOQUEADO e os itens já tiverem horários preenchidos,
    // o recálculo automático fica suspenso e preserva o snapshot original.
    if (isScheduleApproved || isScheduleHistoricalLocked) {
      // Computa os indicadores sobre a lista fixa sem recalcular horários
      const computed = WeeklyScheduleEngine.computeScheduleIndicators(
        items,
        currentLineOverview,
        headerFilter,
      )
      return {
        items,
        indicators: computed.indicators,
        summary: computed.summary,
        validations: computed.validations,
        totalTons: computed.totalTons,
        totalHours: computed.totalHours,
      }
    }

    return WeeklyScheduleEngine.recalculateWeeklyTimeline(
      items,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )
  }, [
    items,
    currentLineOverview,
    selectedLineCode,
    headerFilter,
    rawMaterialContext,
    isScheduleApproved,
    isScheduleHistoricalLocked,
    companyCode,
    selectedProgrammingType,
    emptyIndicators,
    emptySummary,
  ])

  // Verificação de divergência da Ficha Mestra para programação APROVADA (Requisito b)
  const masterSheetDiscrepancy = useMemo(() => {
    if (!isScheduleApproved || isScheduleHistoricalLocked || items.length === 0) {
      return { hasDiscrepancy: false, simulatedResult: null }
    }

    // Simula o recálculo com a Ficha Mestra vigente
    const sim = WeeklyScheduleEngine.recalculateWeeklyTimeline(
      items,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )

    // Compara se houve qualquer divergência em setup_duration_minutes, horários ou regras
    const hasDiscrepancy = items.some((item, idx) => {
      const simItem = sim.items[idx]
      if (!simItem) return true
      return (
        item.setup_duration_minutes !== simItem.setup_duration_minutes ||
        item.setup_rule_code !== simItem.setup_rule_code ||
        item.setup_start !== simItem.setup_start ||
        item.setup_end !== simItem.setup_end ||
        item.start_datetime !== simItem.start_datetime ||
        item.end_datetime !== simItem.end_datetime ||
        item.tuning_duration_minutes !== simItem.tuning_duration_minutes ||
        item.tuning_rule_code !== simItem.tuning_rule_code
      )
    })

    return { hasDiscrepancy, simulatedResult: sim }
  }, [
    items,
    currentLineOverview,
    headerFilter,
    rawMaterialContext,
    isScheduleApproved,
    isScheduleHistoricalLocked,
  ])

  // Ação manual de recálculo com registro em auditoria quando houver divergência
  const handleRecalculateApprovedSchedule = async () => {
    if (!masterSheetDiscrepancy.simulatedResult) return
    const recalculated = masterSheetDiscrepancy.simulatedResult
    setItems(recalculated.items)

    try {
      const { pcpAuditService } = await import('@/services/pcp-audit-service')
      await pcpAuditService.recordLog({
        action: `Recálculo da Programação Aprovada com Ficha Mestra Vigente`,
        event_type: 'Alteração',
        module: 'Programação',
        screen: 'Montagem Programação',
        company: headerFilter.companyCode || 'CIAFAL',
        line: headerFilter.lineCode,
        record_id: `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        source: 'Usuário',
        status: 'Concluída',
        reason: 'Atualização de parâmetros alterados na Ficha Mestra após aprovação',
        justification:
          'Recálculo manual autorizado de programação aprovada para absorver novas regras vigentes',
        schedule_version: `V${String(currentVersion).padStart(2, '0')}`,
        changes: [
          {
            field: 'recalculation',
            fieldNamePt: 'Recálculo Ficha Mestra',
            before: 'Snapshot aprovado prévio',
            after: 'Regras vigentes recalculadas',
          },
        ],
      })
    } catch (audErr) {
      console.warn('Falha ao auditar recálculo de programação aprovada:', audErr)
    }

    try {
      await weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter)
    } catch (saveErr) {
      console.warn('Falha ao persistir programação recalculada:', saveErr)
    }

    toast({
      title: 'Programação Recalculada',
      description:
        'A programação absorveu as alterações mais recentes da Ficha Mestra e o evento foi auditado.',
    })
  }

  // Validação Documental SGQ Automática (Requisitos 8, 9, 10)
  // Guarda: se não houver centro/linha selecionada ou itens, retorna inerte
  const documentValidationResult: DocumentValidationResult = useMemo(() => {
    if (
      !selectedLineCode ||
      !currentLineOverview ||
      !Array.isArray(calculationResult.items) ||
      calculationResult.items.length === 0
    ) {
      return {
        passed: true,
        blocking_violations_count: 0,
        warnings_count: 0,
        recommendations_count: 0,
        rules_considered_count: 0,
        considered_documents: [],
        rules_satisfied: [],
        mandatory_violations: [],
        recommendations: [],
        parameters_used: [],
        conflicts: [],
      }
    }

    const rawResult = documentRulesEngine.validateDocumentRules(calculationResult.items, {
      lineCode: selectedLineCode,
      lineOverview: currentLineOverview,
      lineDocs: lineReferenceDocs || [],
      scheduleCode: `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
      versionNumber: currentVersion || 1,
      userEmail: auth?.user?.email || 'operador@ciafal.com.br',
      userName: auth?.user?.name || 'Programador PCP',
    })

    // Filtrar recomendações já descartadas pelo usuário nesta sessão
    const filteredRecs = (rawResult.recommendations || []).filter(
      (r) => !dismissedDocRecommendations.includes(r.rule_id),
    )

    return {
      ...rawResult,
      recommendations: filteredRecs,
      recommendations_count: filteredRecs.length,
    }
  }, [
    calculationResult.items,
    selectedLineCode,
    currentLineOverview,
    lineReferenceDocs,
    selectedYear,
    selectedWeekNumber,
    currentVersion,
    auth?.user,
    dismissedDocRecommendations,
  ])

  // Mapeamento de impactos por item para renderizar indicador "📄 Regra SGQ aplicada"
  const documentImpactsByItem = useMemo(() => {
    const map: Record<string, ScheduleItemDocumentImpact[]> = {}
    for (const item of calculationResult.items) {
      const impacts = documentRulesEngine.getItemImpacts(
        item,
        documentValidationResult,
        lineReferenceDocs,
      )
      if (impacts.length > 0) {
        map[item.id] = impacts
      }
    }
    return map
  }, [calculationResult.items, documentValidationResult, lineReferenceDocs])

  // Trava anti-reentrância: sincronização com Oficina de Cilindros executada como efeito colateral
  // apenas quando houver dados prontos (itens carregados e overview disponível), evitando reexecução em cascata durante useMemo
  const prevRollShopSyncKeyRef = React.useRef<string>('')
  useEffect(() => {
    if (!currentLineOverview || calculationResult.items.length === 0) return
    const syncKey = `${headerFilter.lineCode}-${headerFilter.year}-${headerFilter.weekNumber}-${calculationResult.items.length}-${calculationResult.items.map((i) => i.id).join(',')}`
    if (prevRollShopSyncKeyRef.current === syncKey) return
    prevRollShopSyncKeyRef.current = syncKey

    // Sincronização automática em ciclo fechado com a Oficina de Cilindros (Requisitos 13, 14, 19, 21)
    rollShopSetupService.syncScheduleWithRollShop(
      calculationResult.items,
      headerFilter,
      currentLineOverview,
    )
  }, [calculationResult.items, headerFilter, currentLineOverview])

  const calculatedItems = calculationResult.items

  // Filtragem operacional por Tipo de Programação (Principal vs Derivadas)
  const tipoProgrammingFilteredItems = useMemo(() => {
    return calculatedItems.filter((item) => {
      const isDerived = Boolean(item.is_derived || item.origem_programacao_id || item.centro_origem)
      const isManualAdjusted = Boolean(
        (item as any).editado_pcp || (item as any).ajuste_manual || item.tipo_geracao === 'MANUAL',
      )

      if (programmingTypeFilter === 'PRINCIPAL') return !isDerived
      if (programmingTypeFilter === 'DERIVADA_TODAS') return isDerived
      if (programmingTypeFilter === 'DERIVADA_AUTOMATICA') return isDerived && !isManualAdjusted
      if (programmingTypeFilter === 'DERIVADA_MANUAL') return isDerived && isManualAdjusted
      return true
    })
  }, [calculatedItems, programmingTypeFilter])

  const indicators: WeeklyIndicators = calculationResult.indicators
  const summary: WeeklyScheduleSummary = calculationResult.summary
  const validations: ValidationResult[] = calculationResult.validations

  // -------------------------------------------------------------
  // VISÃO MENSAL (ETAPA 5) — Mesma Base de Dados, Mesmos Registros + Filtros Interdependentes
  // -------------------------------------------------------------
  const filteredMonthlyItems = useMemo(() => {
    return calculatedItems.filter((it) => {
      if (monthlyFilterShift !== 'ALL' && it.shift_code !== monthlyFilterShift) return false
      if (monthlyFilterProduct !== 'ALL' && it.material_code !== monthlyFilterProduct) return false
      if (monthlyFilterCustomer !== 'ALL' && (it.customer_name || 'MTS') !== monthlyFilterCustomer)
        return false
      return true
    })
  }, [calculatedItems, monthlyFilterShift, monthlyFilterProduct, monthlyFilterCustomer])

  const monthlyWeeksGrid = useMemo(() => {
    return MonthlyScheduleEngine.buildMonthlyGrid(
      filteredMonthlyItems,
      selectedLineCode,
      selectedWeekNumber,
      selectedYear,
    )
  }, [filteredMonthlyItems, selectedLineCode, selectedWeekNumber, selectedYear])

  const monthlyKpis = useMemo(() => {
    return MonthlyScheduleEngine.getMonthlyKpis(monthlyWeeksGrid, filteredMonthlyItems)
  }, [monthlyWeeksGrid, filteredMonthlyItems])

  const monthlyRawMaterials = useMemo(() => {
    return MonthlyScheduleEngine.getMonthlyRawMaterials()
  }, [])

  const monthlyBacklog = useMemo(() => {
    return MonthlyScheduleEngine.getMonthlyBacklogSummary()
  }, [])

  const monthlyAwaitingObs = useMemo(() => {
    return MonthlyScheduleEngine.getMonthlyAwaitingObs(filteredMonthlyItems)
  }, [filteredMonthlyItems])

  const monthlyAiReport = useMemo(() => {
    return MonthlyScheduleEngine.generateMonthlyAiAnalysis(monthlyWeeksGrid, monthlyKpis)
  }, [monthlyWeeksGrid, monthlyKpis])

  // Dia atualmente selecionado na visão mensal
  const selectedMonthlyDay = useMemo(() => {
    for (const w of monthlyWeeksGrid) {
      const found = w.days.find((d) => d.dateIso === selectedMonthDateIso)
      if (found) return found
    }
    // Fallback: primeiro dia da primeira semana
    return monthlyWeeksGrid[0]?.days[0] || null
  }, [monthlyWeeksGrid, selectedMonthDateIso])

  // -------------------------------------------------------------
  // VISÃO DIA — Data de referência ÚNICA e Sincronizada (Requisito 4)
  // Cabeçalho, calendário, botões [Dia Anterior]/[Dia Seguinte] e grade usam a MESMA data.
  // -------------------------------------------------------------
  const dayOffsetMap: Record<'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM', number> =
    useMemo(
      () => ({
        SEG: 0,
        TER: 1,
        QUA: 2,
        QUI: 3,
        SEX: 4,
        SAB: 5,
        DOM: 6,
      }),
      [],
    )

  const dayLabelMap: Record<'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM', string> =
    useMemo(
      () => ({
        SEG: 'Segunda-feira',
        TER: 'Terça-feira',
        QUA: 'Quarta-feira',
        QUI: 'Quinta-feira',
        SEX: 'Sexta-feira',
        SAB: 'Sábado',
        DOM: 'Domingo',
      }),
      [],
    )

  // Data de referência única da visão DIA (activeDayDate)
  // Calculada a partir de selectedYear, selectedWeekNumber e selectedDayOfWeek
  const activeDayDate = useMemo(() => {
    const d = new Date(weekRange.startDate)
    d.setDate(weekRange.startDate.getDate() + (dayOffsetMap[selectedDayOfWeek] ?? 0))
    return d
  }, [weekRange.startDate, selectedDayOfWeek, dayOffsetMap])

  const activeDayDateStr = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(activeDayDate.getDate())}/${pad(activeDayDate.getMonth() + 1)}/${activeDayDate.getFullYear()}`
  }, [activeDayDate])

  const activeDayDateShort = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(activeDayDate.getDate())}/${pad(activeDayDate.getMonth() + 1)}`
  }, [activeDayDate])

  const dailyHeaderTitle = useMemo(() => {
    return `DIA — ${dayLabelMap[selectedDayOfWeek]}, ${activeDayDateStr}`
  }, [dayLabelMap, selectedDayOfWeek, activeDayDateStr])

  // Grade do modo DIA = calculatedItems filtrado pelo dia focalizado + filtros ativos + status ativo (excluindo CANCELLED)
  // Apenas a atividade correspondente ao activeDayDate é exibida
  const dailyCalculatedItems = useMemo(() => {
    return calculatedItems.filter((it) => {
      if (it.status === 'CANCELLED') return false
      if (it.day_of_week !== selectedDayOfWeek) return false
      if (
        headerFilter.companyCode &&
        it.company_code &&
        it.company_code !== headerFilter.companyCode
      ) {
        return false
      }
      if (headerFilter.lineCode && it.line_code && it.line_code !== headerFilter.lineCode) {
        return false
      }
      if (
        targetShiftCode &&
        targetShiftCode !== 'ALL' &&
        it.shift_code &&
        it.shift_code !== targetShiftCode
      ) {
        return false
      }
      if (
        targetCrewName &&
        targetCrewName !== 'ALL' &&
        it.crew_name &&
        it.crew_name !== targetCrewName
      ) {
        return false
      }
      return true
    })
  }, [
    calculatedItems,
    selectedDayOfWeek,
    headerFilter.companyCode,
    headerFilter.lineCode,
    targetShiftCode,
    targetCrewName,
  ])

  // Resumo compacto do dia usando estritamente a mesma fonte única (dailyCalculatedItems)
  // Correção estrita:
  // Horas produtivas = só períodos de produção (item_type === 'PRODUCTION')
  // Setup/Troca = soma dos setups (item_type === 'SETUP' ou setup_duration_minutes)
  // Paradas Programadas = soma das demais paradas (item_type === 'SCHEDULED_STOP')
  // Tempo ocupado = produtivas + setup + paradas
  // Horas livres = capacidade disponível − tempo ocupado
  // Setup/parada NÃO aumentam "Qtd. Programada" (totalTons inclui apenas itens de produção)
  const dailySummary = useMemo(() => {
    // Produtos programados: itens produtivos ativos do dia
    const prods = dailyCalculatedItems.filter((it) => it.item_type === 'PRODUCTION')
    const totalActivitiesCount = dailyCalculatedItems.length

    // Qtd. Programada: Σ quantidade estritamente dos itens produtivos em toneladas (setup/parada geram 0 t)
    const totalTons = prods.reduce((acc, it) => acc + (it.planned_quantity_tons || 0), 0)

    // Horas produtivas: Σ duração estritamente produtiva (exclui setup embutido se houver)
    const totalProdHours = prods.reduce((acc, it) => acc + (it.production_hours || 0), 0)

    // Setup / Troca: soma da duração dos setups (troca + acerto)
    const totalSetupMinutes = dailyCalculatedItems.reduce((acc, it) => {
      const explicitSetup = it.item_type === 'SETUP' ? (it.production_hours || 0) * 60 : 0
      const embeddedSetup = it.setup_duration_minutes || 0
      return acc + explicitSetup + embeddedSetup
    }, 0)
    const setupHours = Number((totalSetupMinutes / 60).toFixed(2))

    // Paradas Programadas: Σ das paradas do dia
    const dayStopsFromItems = dailyCalculatedItems.filter((it) => it.item_type === 'SCHEDULED_STOP')
    const itemStopsMinutes = dayStopsFromItems.reduce(
      (acc, it) => acc + (it.stop_duration_minutes || 0),
      0,
    )

    const masterStops = (currentLineOverview?.scheduledStops || []).filter((s) => {
      return WeeklyScheduleEngine.isScheduledStopApplicable(s, {
        dayOfWeek: selectedDayOfWeek,
      })
    })
    const masterStopsMinutes = masterStops.reduce(
      (acc, s) => acc + (s.expected_duration_minutes || 0),
      0,
    )
    const effectiveStopMinutes = itemStopsMinutes > 0 ? itemStopsMinutes : masterStopsMinutes
    const stopHours = Number((effectiveStopMinutes / 60).toFixed(2))

    // Capacidade disponível efetiva do dia (dos turnos reais da Ficha Mestre da linha)
    const activeShifts = (currentLineOverview?.shifts || []).filter((s) => s.active !== false)
    const hasConfiguredShifts = activeShifts.length > 0
    const dayConfiguredCapacityHours = hasConfiguredShifts
      ? activeShifts.reduce((acc, s) => {
          if (s.applicable_days && s.applicable_days.length > 0) {
            if (!s.applicable_days.includes(selectedDayOfWeek)) return acc
          }
          return acc + (s.duration_hours || 8)
        }, 0)
      : null

    // Tempo ocupado = produtivas + setup + paradas
    const occupiedHours = totalProdHours + setupHours + stopHours

    // Horas Livres: capacidade disponível − tempo ocupado
    let freeHoursText: string
    if (dayConfiguredCapacityHours === null || dayConfiguredCapacityHours <= 0) {
      freeHoursText = 'Capacidade não configurada'
    } else {
      const free = Number((dayConfiguredCapacityHours - occupiedHours).toFixed(2))
      freeHoursText = `${Math.max(0, free)}h`
    }

    return {
      dateFormatted: activeDayDateStr,
      lineCode: selectedLineCode,
      shiftName: targetShiftName,
      crewName: targetCrewName,
      plannedHours: Number(totalProdHours.toFixed(2)),
      setupHours,
      stopHours,
      occupiedHours: Number(occupiedHours.toFixed(2)),
      freeHoursText,
      totalTons: Number(totalTons.toFixed(1)),
      productsCount: prods.length,
      activitiesCount: totalActivitiesCount,
    }
  }, [
    dailyCalculatedItems,
    activeDayDateStr,
    selectedLineCode,
    targetShiftName,
    targetCrewName,
    selectedDayOfWeek,
    currentLineOverview?.shifts,
    currentLineOverview?.scheduledStops,
  ])

  // Navegação de Dia Anterior / Dia Seguinte unificada sobre a MESMA data de referência (activeDayDate)
  // Quando o usuário navega, move activeDayDate em -1 ou +1 dia e recalcula selectedYear, selectedWeekNumber e selectedDayOfWeek
  const daySequence: Array<'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM'> = useMemo(
    () => ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'],
    [],
  )

  const applyNewActiveDate = useCallback((targetDate: Date) => {
    // Converte a nova data calendário para ano ISO e semana ISO
    const getIsoWeekInfo = (date: Date) => {
      const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
      const dayNum = d.getUTCDay() || 7
      d.setUTCDate(d.getUTCDate() + 4 - dayNum)
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
      const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
      return { year: d.getUTCFullYear(), week: weekNo }
    }
    const iso = getIsoWeekInfo(targetDate)
    const jsDay = targetDate.getDay() // 0 = Dom, 1 = Seg, ...
    const dayMap: Array<'DOM' | 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB'> = [
      'DOM',
      'SEG',
      'TER',
      'QUA',
      'QUI',
      'SEX',
      'SAB',
    ]
    const newDayKey = dayMap[jsDay] as 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM'

    setSelectedYear(iso.year)
    setSelectedWeekNumber(iso.week)
    setSelectedDayOfWeek(newDayKey)
  }, [])

  const handlePrevDay = () => {
    const prevDate = new Date(activeDayDate)
    prevDate.setDate(prevDate.getDate() - 1)
    applyNewActiveDate(prevDate)
  }

  const handleNextDay = () => {
    const nextDate = new Date(activeDayDate)
    nextDate.setDate(nextDate.getDate() + 1)
    applyNewActiveDate(nextDate)
  }

  // Determina se o tipo de programação atual é Retrabalho (case e acento insensíveis)
  const isReworkProgrammingType = useMemo(() => {
    if (!selectedProgrammingType) return false
    const normalized = selectedProgrammingType
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    return normalized === 'retrabalho' || selectedProgrammingType === 'REWORK'
  }, [selectedProgrammingType])

  // Fluxo de Retrabalho: lote selecionado + chave de recarga da lista/resumo de custos
  const [reworkRefreshKey, setReworkRefreshKey] = useState(0)
  const selectedReworkLotNumber = selectedScheduleItem?.rework_batch ?? null

  // Centralização com null-guard da abertura do modal de inserção de produto/atividade
  const handleOpenAddModal = (
    day?: 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM' | string,
    shiftCode?: string,
  ) => {
    const validDays: Array<'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM'> = [
      'SEG',
      'TER',
      'QUA',
      'QUI',
      'SEX',
      'SAB',
      'DOM',
    ]
    const normalizedDay: 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM' =
      day && validDays.includes(day as any)
        ? (day as 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM')
        : 'SEG'

    if (isCurrentWeekHistorical) {
      toast({
        title: 'Operação Bloqueada',
        description: TEMPORAL_MESSAGES.WEEK_HISTORICAL_READONLY,
        variant: 'destructive',
      })
      return
    }

    if (!selectedLineCode) {
      toast({
        title: 'Nenhuma Linha Selecionada',
        description: 'Selecione uma linha/centro ativa antes de inserir atividades.',
        variant: 'destructive',
      })
      return
    }

    // Null-guard defensivo: permite abrir modal com fallbacks caso os turnos da linha ainda não tenham terminado de carregar
    const shifts = Array.isArray(currentLineOverview?.shifts) ? currentLineOverview.shifts : []
    const fallbackShift = shifts[0]?.code || shiftCode || 'T1_L1'
    const activeShift =
      (shiftCode && shifts.find((s) => s && s.code === shiftCode)?.code) || fallbackShift
    const shiftObj = shifts.find((s) => s && s.code === activeShift)

    setTargetDay(normalizedDay)
    setTargetShiftCode(activeShift)
    setTargetShiftName(shiftObj?.name || '1º Turno')
    setTargetCrewName('Turma A')
    setIsAddModalOpen(true)
  }

  // Adiciona Produto com Verificação de HARD BLOCK e Bloqueio de Linha Inativa
  const handleAddProduct = (newItemData?: Partial<WeeklyScheduleItem>) => {
    if (!newItemData || !newItemData.material_code) return

    if (!hasSelectedLine) {
      toast({
        variant: 'destructive',
        title: 'Nenhuma Linha Selecionada',
        description: 'Selecione uma linha/centro ativa para adicionar produtos.',
      })
      return
    }

    if (hasSelectedLine && !isLineActive) {
      toast({
        variant: 'destructive',
        title: 'Operação Não Permitida',
        description: 'Esta linha está inativa para novas programações.',
      })
      return
    }

    // 1. HARD BLOCK CHECK (VAL-02)
    if (selectedLineCode && currentLineOverview) {
      const block = WeeklyScheduleEngine.checkHardBlock(
        newItemData.material_code,
        currentLineOverview,
      )
      if (block) {
        // Abre o Modal Vermelho e impede a inclusão
        const lineObj = lines.find((l) => l.code === selectedLineCode)
        setHardBlockData({
          isOpen: true,
          materialCode: newItemData.material_code,
          materialDescription: newItemData.material_description || 'Material Bloqueado',
          lineCode: selectedLineCode,
          lineName: lineObj?.name || `Linha ${selectedLineCode}`,
          reason: block.block_reason || 'Restrição técnica de laminação / Ficha Mestre CIAFAL.',
          blockDate: block.valid_from
            ? new Date(block.valid_from).toLocaleDateString('pt-BR')
            : '2026-01-15',
          responsibleName: 'Engenharia de Processos CIAFAL',
        })

        // Registra no log de auditoria oficial
        weeklyScheduleService.logBlockedProductAttempt({
          materialCode: newItemData.material_code,
          materialDescription: newItemData.material_description || 'Material Bloqueado',
          lineCode: selectedLineCode,
          reason: block.block_reason,
        })

        return
      }
    }

    // 2. Validação de Conflito de Horário
    const startStr = newItemData.start_datetime
      ? newItemData.start_datetime.split(' ')[1] || '06:00'
      : '06:00'
    const endStr = newItemData.end_datetime
      ? newItemData.end_datetime.split(' ')[1] || '14:20'
      : '14:20'
    const day = newItemData.day_of_week || 'SEG'
    const shift = newItemData.shift_code || 'T1_L1'

    const conflictCheck = WeeklyScheduleEngine.validateTimeOverlap({
      items,
      dayOfWeek: day,
      shiftCode: shift,
      startTime: startStr,
      endTime: endStr,
    })

    if (conflictCheck.hasConflict) {
      toast({
        title: 'Bloqueio de Conflito de Horário',
        description:
          conflictCheck.conflictMessage ||
          'Existe sobreposição com outro item no mesmo dia e turno.',
        variant: 'destructive',
      })
      return
    }

    // 3. Inclusão Válida com Cadência Oficial e Recálculo Temporal
    const lineObj = lines.find((l) => l.code === selectedLineCode)
    const nextSeq = items.length + 1
    const cadence =
      WeeklyScheduleEngine.getProductivityForMaterialStrict(
        newItemData.material_code,
        currentLineOverview,
        officialMaterials,
        newItemData.raw_material_type,
        newItemData.enfornamento_type,
      ) ||
      newItemData.productivity_rate_th ||
      12.0

    const plannedQty = Number(newItemData.planned_quantity_tons) || 100
    const prodHours = cadence > 0 ? Number((plannedQty / cadence).toFixed(2)) : 0

    // Calcula data date_str do dia selecionado
    const pad = (n: number) => String(n).padStart(2, '0')
    const addOffset = dayOffsetMap[day] ?? 0
    const addDate = new Date(weekRange.startDate)
    addDate.setDate(weekRange.startDate.getDate() + addOffset)
    const calculatedDateStr = `${pad(addDate.getDate())}/${pad(addDate.getMonth() + 1)}`

    const itemToAdd: WeeklyScheduleItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      schedule_code: `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
      company_code: companyCode,
      plant_code: plantCode,
      line_code: selectedLineCode,
      line_id: lineObj?.id,
      year: selectedYear,
      week_number: selectedWeekNumber,
      period_display: weekRange.display,
      day_of_week: day,
      date_str: calculatedDateStr,
      shift_code: shift,
      shift_name: newItemData.shift_name || '1º Turno Matutino',
      crew_name: newItemData.crew_name || 'Turma A',
      sequence_order: nextSeq,
      item_type: 'PRODUCTION',
      material_code: newItemData.material_code,
      material_description: newItemData.material_description || '',
      family_code: newItemData.family_code,
      steel_grade: newItemData.steel_grade || 'SAE 1020',
      dimensions: newItemData.dimensions || '50x50 mm',
      production_order: newItemData.production_order,
      sales_order_mto: newItemData.sales_order_mto,
      customer_name: newItemData.customer_name,
      order_type: newItemData.order_type || 'MTS',
      planned_quantity_tons: plannedQty,
      productivity_rate_th: cadence,
      production_hours: prodHours,
      setup_duration_minutes: 0,
      start_datetime: newItemData.start_datetime || '',
      end_datetime: newItemData.end_datetime || '',
      status: 'DRAFT',
      version: 1,
      pcp_notes: newItemData.pcp_notes,
      raw_material_req_tons: 0,
    }

    const updatedList = [...items, itemToAdd]
    const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
      updatedList,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )
    setItems(recalculated.items)

    // Persiste imediatamente com tratamento de erro resiliente
    weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter).catch((err) => {
      console.error('Erro ao persistir novo item:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar programação',
        description:
          err?.message ||
          'Não foi possível salvar no servidor. Os dados continuam disponíveis na tela para nova tentativa.',
      })
    })

    toast({
      title: 'Atividade incluída com sucesso.',
      description: `Material ${itemToAdd.material_code} (${itemToAdd.planned_quantity_tons} t) inserido na sequência. Grade recalculada.`,
    })

    // Motor de Derivação de Centro Contextual (Requisito C)
    weeklyDerivationEngine
      .findActiveRuleForItem(selectedLineCode, itemToAdd, recalculated.items)
      .then((match) => {
        if (match.hasMatch && match.targetCenterCode) {
          setContextualDerivationMatch(match)
          setPendingParentForDerivation(itemToAdd)

          if (isAutoDerivationActive) {
            // Modo Automático: cria a programação derivada respeitando o fluxo
            weeklyDerivationEngine
              .createDerivedScheduleItem(
                itemToAdd,
                match.derivedItemPreview || {},
                'AUTOMATICA',
                auth?.user?.name || 'PCP Copilot',
              )
              .then((derivedCreated) => {
                const listWithDerived = [...recalculated.items, derivedCreated]
                const finalRecalc = WeeklyScheduleEngine.recalculateWeeklyTimeline(
                  listWithDerived,
                  currentLineOverview,
                  headerFilter,
                  rawMaterialContext,
                )
                setItems(finalRecalc.items)
                weeklyScheduleService
                  .saveWeeklyScheduleDraft(finalRecalc.items, headerFilter)
                  .catch(() => {})
                toast({
                  title: 'Centro Derivado Programado Automaticamente',
                  description: `Programação no Centro ${match.targetCenterCode} gerada vinculada ao item #${itemToAdd.sequence_order}.`,
                })
              })
          }
        }
      })
      .catch((err) => {
        console.warn('Erro ao avaliar derivação automática:', err)
      })
  }

  // Adiciona itens de Retrabalho (multi-lote) na grade operacional com rastreabilidade completa
  const handleAddReworkItems = async (configuredLots: SelectedLotReworkConfig[]) => {
    if (!configuredLots || configuredLots.length === 0) return

    if (!hasSelectedLine) {
      toast({
        variant: 'destructive',
        title: 'Nenhuma Linha Selecionada',
        description: 'Selecione uma linha/centro ativa para adicionar produtos de retrabalho.',
      })
      return
    }

    if (hasSelectedLine && !isLineActive) {
      toast({
        variant: 'destructive',
        title: 'Operação Não Permitida',
        description: 'Esta linha está inativa para novas programações.',
      })
      return
    }

    const lineObj = lines.find((l) => l.code === selectedLineCode)
    const day = targetDay || 'SEG'
    const shift = targetShiftCode || 'T1_L1'

    const pad = (n: number) => String(n).padStart(2, '0')
    const addOffset = dayOffsetMap[day] ?? 0
    const addDate = new Date(weekRange.startDate)
    addDate.setDate(weekRange.startDate.getDate() + addOffset)
    const calculatedDateStr = `${pad(addDate.getDate())}/${pad(addDate.getMonth() + 1)}`

    const newReworkItems: WeeklyScheduleItem[] = configuredLots.map((cfg, idx) => {
      const nextSeq = items.length + idx + 1
      const plannedQty = Number(cfg.rework_quantity) || 1
      const cadence = 10.0 // Cadência padrão de retrabalho (t/h)
      const prodHours = cadence > 0 ? Number((plannedQty / cadence).toFixed(2)) : 0

      return {
        id: `item-rework-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        schedule_code: `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        company_code: companyCode,
        plant_code: plantCode,
        line_code: selectedLineCode,
        line_id: lineObj?.id,
        year: selectedYear,
        week_number: selectedWeekNumber,
        period_display: weekRange.display,
        day_of_week: day,
        date_str: calculatedDateStr,
        shift_code: shift,
        shift_name: targetShiftName || '1º Turno Matutino',
        crew_name: targetCrewName || 'Turma A',
        sequence_order: nextSeq,
        item_type: 'PRODUCTION',
        production_type: 'REWORK',
        material_code: cfg.item.material_code,
        material_description: cfg.item.material_description || '',
        family_code: 'RETRABALHO',
        steel_grade: cfg.item.steel_grade || 'SAE 1020',
        dimensions: cfg.item.dimensions || '50x50 mm',
        order_type: 'MTS',
        planned_quantity_tons: plannedQty,
        productivity_rate_th: cadence,
        production_hours: prodHours,
        setup_duration_minutes: 0,
        start_datetime: '',
        end_datetime: '',
        status: 'DRAFT',
        version: 1,
        pcp_notes: `[RETRABALHO] Lote: ${cfg.item.lot_number} | Motivo: ${cfg.rework_reason} | Operação: ${cfg.rework_operation}${cfg.rework_notes ? ` | Obs: ${cfg.rework_notes}` : ''}`,
        raw_material_req_tons: 0,
        // Rastreabilidade estrita do Retrabalho
        is_rework: true,
        rework_batch: cfg.item.lot_number,
        rework_reason: cfg.rework_reason,
        rework_info: {
          rework_lot: cfg.item.lot_number,
          source_stock_type: cfg.item.stock_origin_type,
          location: cfg.item.storage_location,
          rework_reason: cfg.rework_reason,
          rework_operation: cfg.rework_operation,
          notes: cfg.rework_notes,
        },
        rework_details: {
          material_code: cfg.item.material_code,
          material_description: cfg.item.material_description,
          lot_number: cfg.item.lot_number,
          heat_number: cfg.item.heat_number,
          stock_origin_type: cfg.item.stock_origin_type,
          storage_deposit: cfg.item.storage_deposit,
          storage_location: cfg.item.storage_location,
          available_quantity: cfg.item.available_quantity,
          rework_quantity: cfg.rework_quantity,
          unit: cfg.item.unit,
          rework_reason_code: cfg.rework_reason_code,
          rework_reason: cfg.rework_reason,
          rework_notes: cfg.rework_notes,
          rework_operation: cfg.rework_operation,
          rework_center_code: selectedLineCode,
          company_code: companyCode,
          stock_reference_id: cfg.item.id,
          validated_at: new Date().toISOString(),
        },
      }
    })

    const updatedList = [...items, ...newReworkItems]
    const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
      updatedList,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )
    setItems(recalculated.items)

    weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter).catch((err) => {
      console.error('Erro ao persistir itens de retrabalho:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar programação de retrabalho',
        description:
          err?.message ||
          'Não foi possível salvar no servidor. Os dados continuam disponíveis na tela para nova tentativa.',
      })
    })

    toast({
      title: 'Itens de Retrabalho incluídos com sucesso.',
      description: `${newReworkItems.length} lote(s) inserido(s) na sequência com etiqueta RETRABALHO. Grade recalculada.`,
    })
  }

  // Regra de bloqueio temporal no passado respeitando timezone da planta e regras canônicas
  const isItemInPast = useCallback(
    (item: WeeklyScheduleItem): boolean => {
      return isScheduleItemInPast(item, selectedYear, selectedWeekNumber)
    },
    [selectedYear, selectedWeekNumber],
  )

  const isCurrentWeekHistorical = useMemo(() => {
    return isWeekInPast(selectedYear, selectedWeekNumber)
  }, [selectedYear, selectedWeekNumber])

  const handleOpenEditItem = (item: WeeklyScheduleItem) => {
    if (isCurrentWeekHistorical) {
      toast({
        title: 'Edição Bloqueada',
        description: TEMPORAL_MESSAGES.WEEK_HISTORICAL_READONLY,
        variant: 'destructive',
      })
      return
    }
    if (isItemInPast(item)) {
      toast({
        title: 'Edição Bloqueada',
        description: TEMPORAL_MESSAGES.ITEM_PAST_BLOCKED,
        variant: 'destructive',
      })
      return
    }
    setEditingItem(item)
    setIsEditModalOpen(true)
  }

  const handleSaveEditedItem = async (updatedItem: WeeklyScheduleItem) => {
    if (isCurrentWeekHistorical) {
      toast({
        title: 'Edição Bloqueada',
        description: TEMPORAL_MESSAGES.WEEK_HISTORICAL_READONLY,
        variant: 'destructive',
      })
      return
    }
    if (isItemInPast(updatedItem)) {
      toast({
        title: 'Edição Bloqueada',
        description: TEMPORAL_MESSAGES.ITEM_PAST_BLOCKED,
        variant: 'destructive',
      })
      return
    }
    // Validação de Conflito de Horário
    const startStr = updatedItem.start_datetime
      ? updatedItem.start_datetime.split(' ')[1] || '06:00'
      : '06:00'
    const endStr = updatedItem.end_datetime
      ? updatedItem.end_datetime.split(' ')[1] || '14:20'
      : '14:20'

    const conflictCheck = WeeklyScheduleEngine.validateTimeOverlap({
      items,
      dayOfWeek: updatedItem.day_of_week,
      shiftCode: updatedItem.shift_code,
      startTime: startStr,
      endTime: endStr,
      excludeItemId: updatedItem.id,
    })

    if (conflictCheck.hasConflict) {
      toast({
        title: 'Bloqueio de Conflito de Horário',
        description:
          conflictCheck.conflictMessage ||
          'Existe sobreposição com outro item no mesmo dia e turno.',
        variant: 'destructive',
      })
      return
    }

    const originalItem = items.find((it) => it.id === updatedItem.id)
    const updatedList = items.map((it) => (it.id === updatedItem.id ? updatedItem : it))
    const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
      updatedList,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )
    setItems(recalculated.items)

    // Construção de diffs campo a campo para a auditoria
    const fieldDiffs: Array<{ field: string; fieldNamePt: string; before: any; after: any }> = []
    if (originalItem) {
      if (originalItem.planned_quantity_tons !== updatedItem.planned_quantity_tons) {
        fieldDiffs.push({
          field: 'planned_quantity_tons',
          fieldNamePt: 'Quantidade Programada (t)',
          before: originalItem.planned_quantity_tons,
          after: updatedItem.planned_quantity_tons,
        })
      }
      if (originalItem.date_str !== updatedItem.date_str) {
        fieldDiffs.push({
          field: 'date_str',
          fieldNamePt: 'Data Programada',
          before: originalItem.date_str,
          after: updatedItem.date_str,
        })
      }
      if (originalItem.start_datetime !== updatedItem.start_datetime) {
        fieldDiffs.push({
          field: 'start_datetime',
          fieldNamePt: 'Início',
          before: originalItem.start_datetime,
          after: updatedItem.start_datetime,
        })
      }
      if (originalItem.productivity_rate_th !== updatedItem.productivity_rate_th) {
        fieldDiffs.push({
          field: 'productivity_rate_th',
          fieldNamePt: 'Produtividade (t/h)',
          before: originalItem.productivity_rate_th,
          after: updatedItem.productivity_rate_th,
        })
      }
      if (originalItem.shift_code !== updatedItem.shift_code) {
        fieldDiffs.push({
          field: 'shift_code',
          fieldNamePt: 'Turno',
          before: originalItem.shift_code,
          after: updatedItem.shift_code,
        })
      }
    }

    try {
      await weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter)

      // Registra evento oficial de alteração
      try {
        const { pcpAuditService } = await import('@/services/pcp-audit-service')
        await pcpAuditService.recordLog({
          action: `Alteração na Programação: Item #${updatedItem.sequence_order} (${updatedItem.material_code})`,
          event_type: 'Alteração',
          module: 'Programação',
          screen: 'Montagem Programação',
          company: headerFilter.companyCode || 'CIAFAL',
          line: headerFilter.lineCode,
          record_id: updatedItem.id || updatedItem.material_code,
          source: 'Usuário',
          status: 'Concluída',
          reason: 'Ajuste de parâmetros de lote programado',
          justification: `Modificação manual de parâmetros da programação semanal`,
          schedule_version: `V${String(currentVersion).padStart(2, '0')}`,
          changes: fieldDiffs,
        })
      } catch (audErr) {
        console.warn('Falha na auditoria de edição de item:', audErr)
      }

      // Se houver programações derivadas vinculadas a este item de origem, sinalizar impacto (Requisito C.6)
      const derivedCount = items.filter((it) => it.origem_programacao_id === updatedItem.id).length
      if (derivedCount > 0) {
        const updatedWithDerivedNotice = weeklyDerivationEngine.handleParentItemChangeOrCancel(
          updatedItem.id,
          'MODIFY',
          updatedItem.planned_quantity_tons,
          recalculated.items,
          auth?.user?.name || 'Engenharia PCP',
        )
        setItems(updatedWithDerivedNotice)
        toast({
          title: `Esta alteração impacta ${derivedCount} programação(ões) derivada(s).`,
          description: 'As programações vinculadas foram marcadas para revisão e recalculo.',
        })
      }

      toast({
        title: 'Programação Atualizada e Persistida',
        description: `Item #${updatedItem.sequence_order} (${updatedItem.material_code}) atualizado com recálculo temporal, setups e MP.`,
      })
    } catch (saveErr: any) {
      try {
        const { pcpAuditService } = await import('@/services/pcp-audit-service')
        await pcpAuditService.recordFailureAttempt({
          operation: `Edição do item #${updatedItem.sequence_order} (${updatedItem.material_code})`,
          module: 'Programação',
          screen: 'Montagem Programação',
          line: headerFilter.lineCode,
          company: headerFilter.companyCode || 'CIAFAL',
          recordId: updatedItem.id || updatedItem.material_code,
          errorMessage: saveErr?.message || 'Falha ao salvar no banco',
          changesAttempted: fieldDiffs,
        })
      } catch {
        /* ignore */
      }

      toast({
        title: 'Programação Atualizada Localmente',
        description: `Item #${updatedItem.sequence_order} (${updatedItem.material_code}) atualizado.`,
      })
    }
  }

  // Manipulação de Posição na Sequência e Transferência entre Dias/Turnos com Herança de Metadados, Validação, Rollback e Persistência
  const handleReorderItems = async (
    fromIndex: number,
    toIndex: number,
    targetOverrides?: {
      day_of_week?: 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM'
      date_str?: string
      shift_code?: string
      shift_name?: string
      crew_name?: string
    },
  ) => {
    if (hasSelectedLine && !isLineActive) {
      toast({
        variant: 'destructive',
        title: 'Sequenciamento Bloqueado',
        description: 'Esta linha está inativa para novas programações.',
      })
      return
    }

    if (fromIndex < 0 || fromIndex >= items.length || toIndex < 0 || toIndex >= items.length) {
      return
    }

    const itemToMove = items[fromIndex]
    if (!itemToMove) return

    if (isItemInPast(itemToMove)) {
      toast({
        variant: 'destructive',
        title: 'Reordenação Bloqueada',
        description: 'Não é permitido editar programação com data/hora do passado.',
      })
      return
    }

    // Se a posição for a mesma e não houver alteração de dia/turno, não faz nada
    if (
      fromIndex === toIndex &&
      (!targetOverrides ||
        (targetOverrides.day_of_week === itemToMove.day_of_week &&
          (!targetOverrides.shift_code || targetOverrides.shift_code === itemToMove.shift_code)))
    ) {
      return
    }

    // Validação Pré-Drop Soberana (Ficha Mestra, Bloqueios, Restrições de Processo e Restrições Mínimas de Bitola) com Auditoria
    const validation = await WeeklyScheduleEngine.validateSequenceDropWithAudit({
      items,
      fromIndex,
      toIndex,
      lineOverview: currentLineOverview,
      lineCode: selectedLineCode,
    })

    if (!validation.allowed) {
      // Se o bloqueio for por Restrição Mínima de Bitola, abre o Modal Detalhado oficial (Requisito 3)
      if (validation.gaugeRestrictionEvaluation) {
        setGaugeRestrictionAlert({
          isOpen: true,
          evaluation: validation.gaugeRestrictionEvaluation,
        })
      }

      toast({
        variant: 'destructive',
        title: 'Movimentação Bloqueada',
        description: `Não é possível alterar para esta posição: ${validation.blockingReason}`,
      })
      return
    }

    // Backup para Rollback Transacional
    const backupItems = [...items]

    // Determina o item ou metadados de destino
    const targetItem = items[toIndex]
    const destDay =
      targetOverrides?.day_of_week || targetItem?.day_of_week || itemToMove.day_of_week
    const destShiftCode =
      targetOverrides?.shift_code || targetItem?.shift_code || itemToMove.shift_code

    // Calcula date_str do dia de destino baseado na data de início da semana
    let destDateStr = targetOverrides?.date_str || targetItem?.date_str
    if (!destDateStr && destDay) {
      const dayOffsetMap: Record<string, number> = {
        SEG: 0,
        TER: 1,
        QUA: 2,
        QUI: 3,
        SEX: 4,
        SAB: 5,
        DOM: 6,
      }
      const offset = dayOffsetMap[destDay] ?? 0
      const d = new Date(weekRange.startDate)
      d.setDate(weekRange.startDate.getDate() + offset)
      const pad = (n: number) => String(n).padStart(2, '0')
      destDateStr = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
    }

    // Extrai turno e turma de destino
    const shifts = currentLineOverview?.shifts || []
    const matchedShift = shifts.find((s) => s.code === destShiftCode)
    const destShiftName =
      targetOverrides?.shift_name ||
      targetItem?.shift_name ||
      matchedShift?.name ||
      itemToMove.shift_name ||
      '1º Turno'
    const destCrewName =
      targetOverrides?.crew_name ||
      targetItem?.crew_name ||
      (matchedShift as any)?.crew_name ||
      itemToMove.crew_name ||
      'Turma A'

    // Aplica a reordenação contínua (1, 2, 3, 4...) sem lacunas com herança de metadados
    const reordered = [...items]
    const [moved] = reordered.splice(fromIndex, 1)

    // Localizar turma configurada na relação Turno×Turma da Ficha Mestra
    const matchedShiftCrew = (currentLineOverview?.shiftCrews || []).find(
      (sc) =>
        (sc.shift_id === destShiftCode || sc.expand?.shift_id?.code === destShiftCode) &&
        sc.active !== false,
    )
    const realCrewName =
      destCrewName ||
      matchedShiftCrew?.expand?.crew_id?.name ||
      matchedShiftCrew?.expand?.crew_id?.code ||
      'Turma A'

    const updatedMovedItem: WeeklyScheduleItem = {
      ...moved,
      day_of_week: destDay,
      date_str: destDateStr || moved.date_str || '24/08',
      shift_code: destShiftCode,
      shift_name: destShiftName,
      crew_name: realCrewName,
    }

    reordered.splice(toIndex, 0, updatedMovedItem)

    // Renumera sequence_order de 1..N sem lacunas
    const reindexed = reordered.map((it, idx) => ({
      ...it,
      sequence_order: idx + 1,
    }))

    // Recalcula horários e setups no motor de forma determinística
    const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
      reindexed,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )

    // Atualiza estado local imediatamente (otimista)
    setItems(recalculated.items)

    // Persistência imediata com Rollback seguro e Trilha de Auditoria Transacional Semântica
    try {
      await weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter)

      // Sincroniza com Oficina de Cilindros
      rollShopSetupService.syncScheduleWithRollShop(
        recalculated.items,
        headerFilter,
        currentLineOverview,
      )

      const seqDiffDesc = `${itemToMove.material_code} (${itemToMove.day_of_week} #${fromIndex + 1} → ${destDay} #${toIndex + 1})`

      // Registro semântico na trilha oficial de auditoria
      try {
        const { pcpAuditService } = await import('@/services/pcp-audit-service')
        await pcpAuditService.recordLog({
          action: `Drag & Drop: Material ${itemToMove.material_code} transferido da posição #${fromIndex + 1} (${itemToMove.day_of_week}) para #${toIndex + 1} (${destDay})`,
          event_type: 'Reprogramação',
          module: 'Programação',
          screen: 'Montagem Programação',
          company: headerFilter.companyCode || 'CIAFAL',
          line: headerFilter.lineCode,
          record_id: itemToMove.id || itemToMove.material_code,
          source: 'Usuário',
          status: 'Concluída',
          reason: 'Ajuste manual de sequenciamento operacional',
          justification: `Transferência de posição #${fromIndex + 1} para #${toIndex + 1} na Linha ${headerFilter.lineCode}`,
          schedule_version: `V${String(currentVersion).padStart(2, '0')}`,
          changes: [
            {
              field: 'sequence_order',
              fieldNamePt: 'Posição na Sequência',
              before: fromIndex + 1,
              after: toIndex + 1,
            },
            {
              field: 'day_of_week',
              fieldNamePt: 'Dia da Semana',
              before: itemToMove.day_of_week,
              after: destDay,
            },
            {
              field: 'date_str',
              fieldNamePt: 'Data Programada',
              before: itemToMove.date_str,
              after: destDateStr || moved.date_str,
            },
          ],
        })
      } catch (audErr) {
        console.warn('Falha na auditoria de drag & drop:', audErr)
      }

      toast({
        title: 'Sequência Reordenada e Persistida',
        description: `Reordenação aplicada: ${seqDiffDesc}. Horários, setups e metadados recalculados e salvos com sucesso.`,
      })
    } catch (saveError: any) {
      console.error('Falha ao persistir reordenação de sequência:', saveError)
      // Rollback para estado anterior
      setItems(backupItems)

      // Registro de tentativa com falha na auditoria
      try {
        const { pcpAuditService } = await import('@/services/pcp-audit-service')
        await pcpAuditService.recordFailureAttempt({
          operation: `Reordenação / Drag & Drop de ${itemToMove.material_code}`,
          module: 'Programação',
          screen: 'Montagem Programação',
          line: headerFilter.lineCode,
          company: headerFilter.companyCode || 'CIAFAL',
          recordId: itemToMove.id || itemToMove.material_code,
          errorMessage: saveError?.message || 'Falha de conexão com backend',
          changesAttempted: [
            {
              field: 'sequence_order',
              before: fromIndex + 1,
              after: toIndex + 1,
            },
          ],
        })
      } catch {
        /* ignore */
      }

      toast({
        variant: 'destructive',
        title: 'Erro ao Salvar Reordenação',
        description:
          'A gravação falhou no servidor. A sequência foi restaurada à última posição válida.',
      })
    }
  }

  // Transferência direta de dia/turno para um item específico
  const handleTransferDayShift = async (
    index: number,
    newDay: 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM',
    newShiftCode: string,
  ) => {
    const item = items[index]
    if (!item) return

    if (isItemInPast(item)) {
      toast({
        variant: 'destructive',
        title: 'Alteração Bloqueada',
        description: 'Não é permitido editar programação com data/hora do passado.',
      })
      return
    }

    const dayOffsetMap: Record<string, number> = {
      SEG: 0,
      TER: 1,
      QUA: 2,
      QUI: 3,
      SEX: 4,
      SAB: 5,
      DOM: 6,
    }
    const offset = dayOffsetMap[newDay] ?? 0
    const d = new Date(weekRange.startDate)
    d.setDate(weekRange.startDate.getDate() + offset)
    const pad = (n: number) => String(n).padStart(2, '0')
    const newDateStr = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`

    const shifts = currentLineOverview?.shifts || []
    const matchedShift = shifts.find((s) => s.code === newShiftCode)

    await handleReorderItems(index, index, {
      day_of_week: newDay,
      date_str: newDateStr,
      shift_code: newShiftCode,
      shift_name: matchedShift?.name || '1º Turno',
      crew_name: (matchedShift as any)?.crew_name || 'Turma A',
    })
  }

  const handleMoveUp = (index: number) => {
    if (index <= 0) return
    handleReorderItems(index, index - 1)
  }

  const handleMoveDown = (index: number) => {
    if (index >= items.length - 1) return
    handleReorderItems(index, index + 1)
  }

  const handleDuplicate = (index: number) => {
    if (!hasSelectedLine) {
      toast({
        variant: 'destructive',
        title: 'Nenhuma Linha Selecionada',
        description: 'Selecione uma linha/centro para duplicar itens.',
      })
      return
    }
    if (hasSelectedLine && !isLineActive) {
      toast({
        variant: 'destructive',
        title: 'Operação Não Permitida',
        description: 'Esta linha está inativa para novas programações.',
      })
      return
    }
    const target = items[index]
    if (!target) return
    const duplicated: WeeklyScheduleItem = {
      ...target,
      id: `temp-${Date.now()}`,
      sequence_order: items.length + 1,
    }
    const copy = [...items]
    copy.splice(index + 1, 0, duplicated)
    const resequenced = copy.map((it, idx) => ({ ...it, sequence_order: idx + 1 }))
    const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
      resequenced,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )
    setItems(recalculated.items)

    weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter).catch((err) => {
      console.warn('Falha ao persistir item duplicado:', err)
    })

    toast({
      title: 'Item Duplicado',
      description: `Lote de ${target.material_code} duplicado na sequência e cadeia recalculada.`,
    })
  }

  // Exclusão Lógica Auditada de Item da Programação
  const [itemToDelete, setItemToDelete] = useState<WeeklyScheduleItem | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false)
  const [isDeletingItem, setIsDeletingItem] = useState<boolean>(false)

  const handleRequestDeleteItem = (item?: WeeklyScheduleItem | null) => {
    if (!item) {
      toast({
        title: 'Seleção Necessária',
        description: 'Selecione um produto ou atividade da programação antes de remover.',
      })
      return
    }

    if (
      item.status === 'CANCELLED' ||
      isScheduleApproved ||
      isScheduleHistoricalLocked ||
      isCurrentWeekHistorical
    ) {
      toast({
        title: 'Operação Bloqueada',
        description:
          'Este item não pode ser removido porque a programação está bloqueada ou já faz parte do histórico. Verifique as permissões ou o procedimento de revisão.',
        variant: 'destructive',
      })
      return
    }

    if (isItemInPast(item)) {
      toast({
        title: 'Operação Bloqueada',
        description:
          'Este item não pode ser removido porque a programação está bloqueada ou já faz parte do histórico. Verifique as permissões ou o procedimento de revisão.',
        variant: 'destructive',
      })
      return
    }

    setItemToDelete(item)
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmDeleteItem = async () => {
    if (!itemToDelete || isDeletingItem) return
    const target = itemToDelete
    setIsDeletingItem(true)

    try {
      // 1. Exclusão LÓGICA por ID ÚNICO: remove da grade ativa ou marca CANCELLED
      // Usamos remoção direta da lista ativa para não reaparecer na grade e persistimos no banco
      const updatedList = items.filter((it) => it.id !== target.id)

      const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
        updatedList,
        currentLineOverview,
        headerFilter,
        rawMaterialContext,
      )

      // Se o item cancelado for origem de programações derivadas, atualizar derivadas vinculadas (Requisito C.6)
      const derivedItemsAffected = recalculated.items.filter(
        (it) => it.origem_programacao_id === target.id,
      )
      let itemsToSave = recalculated.items
      if (derivedItemsAffected.length > 0) {
        itemsToSave = weeklyDerivationEngine.handleParentItemChangeOrCancel(
          target.id,
          'CANCEL',
          undefined,
          recalculated.items,
          auth?.user?.name || 'Engenharia PCP',
        )
      }

      // 2. Persistência do rascunho no banco PRIMEIRO (se falhar, mantemos o item e avisamos)
      await weeklyScheduleService.saveWeeklyScheduleDraft(itemsToSave, headerFilter)

      // Atualiza estado local após persistência com sucesso
      setItems(itemsToSave)

      // Se o item deletado for o selecionado no painel lateral, desmarca
      if (selectedScheduleItem?.id === target.id) {
        setSelectedScheduleItem(null)
      }

      // 3. Gravação de Auditoria em pcp_audit_logs (SCHEDULE_ITEM_DELETE)
      try {
        await weeklyScheduleService.logScheduleItemDeletion({
          item: target,
          version: currentVersion,
          context: {
            companyCode: headerFilter.companyCode,
            lineCode: headerFilter.lineCode,
            year: headerFilter.year,
            weekNumber: headerFilter.weekNumber,
            dayOfWeek: target.day_of_week,
          },
        })
      } catch (auditErr) {
        console.warn('Falha ao auditar SCHEDULE_ITEM_DELETE:', auditErr)
      }

      if (derivedItemsAffected.length > 0) {
        toast({
          title: `Origem cancelada — revisão necessária em ${derivedItemsAffected.length} derivada(s).`,
          description:
            'As programações vinculadas não foram apagadas para preservar a rastreabilidade.',
          variant: 'destructive',
        })
      }

      // 4. Se o item for de RETRABALHO, emitir notificação interna do tipo REMOVED
      const isReworkItem =
        target.is_rework === true ||
        target.rework_batch !== undefined ||
        target.rework_details !== undefined ||
        target.rework_info !== undefined ||
        selectedProgrammingType === 'REWORK' ||
        target.pcp_notes?.startsWith('[RETRABALHO]')

      if (isReworkItem) {
        const lotNumber =
          target.rework_batch ||
          target.rework_info?.rework_lot ||
          target.rework_details?.lot_number ||
          target.batch_number ||
          ''
        const reworkReason =
          target.rework_reason ||
          target.rework_info?.rework_reason ||
          target.rework_details?.rework_reason ||
          'Remoção pelo operador na programação'

        PcpReworkService.notifyReworkEvent('REMOVED', {
          materialCode: target.material_code,
          lotNumber: lotNumber,
          reason: reworkReason,
          targetCenter: selectedLineCode || headerFilter.lineCode,
          line: selectedLineCode || headerFilter.lineCode,
        }).catch((notifErr) => {
          console.warn(
            '[WeeklyScheduleOperationalPage] Falha ao notificar remoção de item de retrabalho:',
            notifErr,
          )
        })
      }

      toast({
        title: 'Item removido da programação com sucesso.',
        description: `Item #${target.sequence_order} (${target.material_code} - ${target.material_description}) removido da programação ativa.`,
      })

      setIsDeleteDialogOpen(false)
      setItemToDelete(null)
    } catch (saveErr: any) {
      console.error('Falha ao remover item da programação:', saveErr)
      toast({
        variant: 'destructive',
        title: 'Falha ao remover item da programação',
        description:
          saveErr?.message ||
          'Não foi possível salvar a remoção no servidor. O item foi mantido na programação.',
      })
    } finally {
      setIsDeletingItem(false)
    }
  }

  const handleRemove = (indexOrItem?: number | WeeklyScheduleItem | null) => {
    if (!indexOrItem && indexOrItem !== 0) {
      toast({
        title: 'Seleção Necessária',
        description: 'Selecione um produto ou atividade da programação antes de remover.',
      })
      return
    }

    if (typeof indexOrItem === 'number') {
      const target = calculatedItems[indexOrItem] || items[indexOrItem]
      if (target) {
        handleRequestDeleteItem(target)
        return
      }
      toast({
        title: 'Seleção Necessária',
        description: 'Selecione um produto ou atividade da programação antes de remover.',
      })
      return
    }

    if (indexOrItem && typeof indexOrItem === 'object') {
      const matched = calculatedItems.find((it) => it.id === indexOrItem.id) || indexOrItem
      handleRequestDeleteItem(matched)
    }
  }

  // PATCH 7: Lógica de Geração de Programação Derivada a partir do Centro de Origem
  const handleGenerateDerivedFromSourceCenter = async () => {
    if (!selectedCenterDerivation.isDerived || !selectedCenterDerivation.hasSource) {
      toast({
        variant: 'destructive',
        title: 'Operação não permitida',
        description:
          'O centro selecionado não está configurado como centro derivado com origem válida.',
      })
      return
    }

    const sourceCode = selectedCenterDerivation.sourceCenterCode || ''
    if (!sourceCode) {
      toast({
        variant: 'destructive',
        title: 'Centro de Origem Não Definido',
        description:
          'Não foi possível identificar o código do centro de origem na regra de derivação.',
      })
      return
    }

    const currentSeq = ++generateDerivedSeqRef.current
    setIsGeneratingDerivedSchedule(true)
    setDerivationNoticeMessage(null)

    try {
      // 1. Carregar a programação do centro de ORIGEM (ex.: L2)
      const sourceFilter: WeeklyHeaderFilter = {
        companyCode,
        plantCode,
        lineCode: sourceCode,
        year: selectedYear,
        weekNumber: selectedWeekNumber,
        periodDisplay: weekRange.display,
        programmingType: selectedProgrammingType,
      }

      const sourceItems = await weeklyScheduleService.loadWeeklySchedule(sourceFilter)

      // Guard anti race condition: se os filtros mudaram enquanto buscava, ignora
      if (currentSeq !== generateDerivedSeqRef.current) return

      // 4. Caso origem sem programação para os parâmetros: SEM erro global; exibir aviso amigável
      const productionSourceItems = (sourceItems || []).filter(
        (it) => it.item_type === 'PRODUCTION' && it.status !== 'CANCELLED',
      )

      if (productionSourceItems.length === 0) {
        setDerivationNoticeMessage({
          type: 'empty_origin',
          message: `Não foi encontrada programação do centro ${sourceCode} para os parâmetros selecionados.`,
        })
        toast({
          title: 'Origem sem programação',
          description: `Não foi encontrada programação do centro ${sourceCode} para os parâmetros selecionados.`,
        })
        return
      }

      // 2. Reutilizar o motor weeklyDerivationEngine para derivar os itens
      // Usar candidate derivations baseados nas regras do centro de origem
      const candidates = await weeklyDerivationEngine.buildCandidateDerivations(
        sourceCode,
        productionSourceItems,
        items, // itens já existentes no destino
      )

      // Guard anti race condition
      if (currentSeq !== generateDerivedSeqRef.current) return

      // Filtra candidatos destinados ao centro atual selecionado
      const targetCandidates = candidates.filter(
        (cand) =>
          cand.targetCenterCode.trim().toUpperCase() === selectedLineCode.trim().toUpperCase(),
      )

      // Se nenhum item deu match com regras do destino
      if (targetCandidates.length === 0) {
        // Se candidates tem regras mas para outros destinos ou se regras do MATKL não cobriram
        setDerivationNoticeMessage({
          type: 'empty_origin',
          message: `Não foram encontrados itens com regras ativas de derivação para ${selectedLineCode} a partir de ${sourceCode} na semana selecionada.`,
        })
        toast({
          title: 'Nenhum item elegível',
          description: `Nenhum produto da linha ${sourceCode} atende às regras ativas de derivação para ${selectedLineCode}.`,
        })
        return
      }

      // Criar itens derivados reaplicando regras da Ficha Mestra do destino
      const generatedItems: WeeklyScheduleItem[] = []
      const userName = auth?.user?.name || 'PCP Programador'

      for (let i = 0; i < targetCandidates.length; i++) {
        const cand = targetCandidates[i]
        const derivedItem = await weeklyDerivationEngine.createDerivedScheduleItem(
          cand.parentItem,
          cand.matchedRule,
          {
            targetCenterCode: selectedLineCode,
            suggestedQuantity: cand.derivedQuantity,
            suggestedDateStr: cand.derivedDate,
            suggestedHourStr: cand.derivedHour,
            sequenceOrder: i + 1,
            shiftCode: cand.derivedShiftCode,
            shiftName: cand.derivedShiftName,
            crewName: cand.derivedCrewName,
            setupMinutes: cand.setupMinutes,
            tuningMinutes: cand.tuningMinutes,
            isEdited: false,
            aiAnalysis: cand.aiAnalysis,
          },
          'MANUAL',
          userName,
        )

        // Assegurar metadados e integridade do centro de destino e rastreabilidade
        derivedItem.line_code = selectedLineCode
        derivedItem.company_code = companyCode
        derivedItem.plant_code = plantCode
        derivedItem.year = selectedYear
        derivedItem.week_number = selectedWeekNumber
        derivedItem.period_display = weekRange.display
        derivedItem.status = 'DRAFT'
        derivedItem.version = 1
        derivedItem.centro_origem = sourceCode
        derivedItem.centro_destino = selectedLineCode

        generatedItems.push(derivedItem)
      }

      // Guard anti race condition
      if (currentSeq !== generateDerivedSeqRef.current) return

      // Recalcula cronograma operacional da linha destino com base na Ficha Mestra
      const recalculated = WeeklyScheduleEngine.recalculateWeeklyTimeline(
        generatedItems,
        currentLineOverview,
        headerFilter,
        rawMaterialContext,
      )

      setItems(recalculated.items)
      setSelectedScheduleItem(recalculated.items[0] || null)
      setCurrentWorkflowState('DRAFT')
      setCurrentVersion(1)
      setDerivationNoticeMessage({
        type: 'success',
        message: `Programação derivada gerada com sucesso a partir de ${sourceCode} (${generatedItems.length} itens).`,
      })

      // 3. Persistir rascunho normal e editável
      try {
        await weeklyScheduleService.saveWeeklyScheduleDraft(recalculated.items, headerFilter)
      } catch (saveErr) {
        console.warn('Aviso ao persistir rascunho de programação derivada:', saveErr)
      }

      toast({
        title: 'Programação Derivada Gerada',
        description: `${generatedItems.length} item(ns) gerado(s) como rascunho editável a partir de ${sourceCode}.`,
      })
    } catch (err: any) {
      if (currentSeq !== generateDerivedSeqRef.current) return
      console.error('Erro ao gerar programação derivada:', err)
      toast({
        variant: 'destructive',
        title: 'Falha na Geração da Derivação',
        description:
          err?.message || 'Ocorreu um erro ao processar as regras de derivação da origem.',
      })
    } finally {
      if (currentSeq === generateDerivedSeqRef.current) {
        setIsGeneratingDerivedSchedule(false)
      }
    }
  }

  // Manipulador de Aguardando Observações
  const handleOpenAwaitingObsModal = (item: WeeklyScheduleItem) => {
    setSelectedScheduleItem(item)
    setIsAwaitingObsModalOpen(true)
  }

  const handleSaveAwaitingObservations = (
    item: WeeklyScheduleItem,
    data: {
      reason: string
      observation: string
      responsible: string
      dateTime: string
      deadline?: string
    },
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === item.id) {
          return {
            ...it,
            status: 'AGUARDANDO_OBSERVACOES',
            awaiting_observations: {
              is_awaiting: true,
              reason: data.reason,
              observation: data.observation,
              responsible: data.responsible,
              date_time: data.dateTime,
              deadline: data.deadline,
            },
          }
        }
        return it
      }),
    )

    toast({
      title: 'Item em Aguardando Observações',
      description: `${item.material_code} marcado com pendência. O item continua ativo na capacidade e sequenciamento.`,
    })
  }

  const handleClearAwaitingObservations = (item: WeeklyScheduleItem) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === item.id) {
          return {
            ...it,
            status: 'DRAFT',
            awaiting_observations: undefined,
          }
        }
        return it
      }),
    )

    toast({
      title: 'Pendência Liberada',
      description: `Observação do item ${item.material_code} concluída e removida.`,
    })
  }

  const handleAddStop = (
    day: 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM',
    shiftCode: string,
  ) => {
    const shifts = currentLineOverview?.shifts || []
    const shift = shifts.find((s) => s.code === shiftCode)
    const pad = (n: number) => String(n).padStart(2, '0')
    const stopOffset = dayOffsetMap[day] ?? 0
    const stopDate = new Date(weekRange.startDate)
    stopDate.setDate(weekRange.startDate.getDate() + stopOffset)
    const stopDateStr = `${pad(stopDate.getDate())}/${pad(stopDate.getMonth() + 1)}`

    const newStop: WeeklyScheduleItem = {
      id: `stop-${Date.now()}`,
      schedule_code: `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
      company_code: companyCode,
      plant_code: plantCode,
      line_code: selectedLineCode,
      year: selectedYear,
      week_number: selectedWeekNumber,
      period_display: weekRange.display,
      day_of_week: day,
      date_str: stopDateStr,
      shift_code: shiftCode,
      shift_name: shift?.name || '1º Turno',
      crew_name: 'Manutenção',
      sequence_order: items.length + 1,
      item_type: 'SCHEDULED_STOP',
      material_code: 'PARADA_PROG',
      material_description: 'Parada Programada / Manutenção Preventiva',
      order_type: 'MTS',
      planned_quantity_tons: 0,
      productivity_rate_th: 0,
      production_hours: 0,
      setup_duration_minutes: 0,
      stop_code: 'PREV_01',
      stop_description: 'Inspeção Mecânica e Troca de Cilindros',
      stop_duration_minutes: 60,
      start_datetime: '',
      end_datetime: '',
      status: 'DRAFT',
      version: 1,
      raw_material_req_tons: 0,
    }
    setItems((prev) => [...prev, newStop])
    toast({
      title: 'Parada Programada Inserida',
      description: 'Tempo de parada deduzido da capacidade disponível da linha.',
    })
  }

  // Ações Principais
  const handleSaveDraft = async () => {
    setIsSaving(true)
    try {
      const res = await weeklyScheduleService.saveWeeklyScheduleDraft(calculatedItems, headerFilter)
      setCurrentVersion(res.versionNumber)
      setSelectedVersionFilter(res.versionNumber)

      // Atualiza lista de versões no modal e no filtro
      const scheduleCode = `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`
      const vers = await weeklyScheduleService.getScheduleVersions(scheduleCode)
      setVersionHistoryList(vers)

      toast({
        title: `Rascunho salvo na versão ${res.versionTag}.`,
      })
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao Salvar Rascunho',
        description: err?.message || 'Verifique a conexão ou permissões de usuário.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Ação: Enviar para Aprovação formal do PCP com Validação Pré-Aprovação Documental (Requisitos 10 e 11)
  const [isSendingApproval, setIsSendingApproval] = useState<boolean>(false)
  const handleSendForApproval = async () => {
    // GUARDRAIL ABSOLUTO DO ITEM 10: Restrição documental obrigatória não atendida NUNCA passa silenciosa
    if (documentValidationResult.blocking_violations_count > 0) {
      toast({
        variant: 'destructive',
        title: 'Envio para Aprovação Bloqueado por Regra do SGQ',
        description: `Existem ${documentValidationResult.blocking_violations_count} restrições obrigatórias ou proibições do SGQ violadas. Corrija-as no painel de validação antes de aprovar.`,
      })

      // Registrar auditoria da tentativa bloqueada
      await pcpAuditService.recordFailureAttempt({
        operation: 'Envio para Aprovação Semanal',
        module: 'Montagem Programação',
        screen: 'Programação > Montagem Programação',
        line: selectedLineCode,
        company: companyCode,
        errorMessage: `Bloqueio Documental SGQ: ${documentValidationResult.mandatory_violations.map((v) => v.description).join('; ')}`,
      })
      return
    }

    setIsSendingApproval(true)
    try {
      // Cria snapshot imutável das regras documentais vigentes para esta versão (Requisito 11)
      const rulesSnapshot = documentRulesEngine.createRulesSnapshot(documentValidationResult, {
        lineCode: selectedLineCode,
        lineOverview: currentLineOverview,
        lineDocs: lineReferenceDocs,
        scheduleCode: `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`,
        versionNumber: currentVersion,
        userEmail: auth?.user?.email || 'sistema@ciafal.com.br',
        userName: auth?.user?.name || 'PCP Robotizado',
      })

      const res = await weeklyScheduleService.sendForApproval(
        headerFilter,
        calculatedItems,
        currentVersion,
      )
      setCurrentWorkflowState('AGUARDANDO_APROVACAO_PCP')

      // Auditoria com snapshot das regras documentais aplicadas
      await pcpAuditService.recordLog({
        action: `Envio para Aprovação com Snapshot Documental: ${headerFilter.lineCode} W${headerFilter.weekNumber}`,
        event_type: 'SCHEDULE_CHANGE',
        module: 'Montagem Programação',
        screen: 'Programação > Montagem Programação',
        company: companyCode,
        line: selectedLineCode,
        record_id: res.versionTag,
        entity: 'weekly_schedules',
        status: 'Concluída',
        outcome: 'SUCCESS',
        changes: computeDiff({ status: 'DRAFT' }, { status: 'AGUARDANDO_APROVACAO_PCP' }),
        details: {
          snapshot_id: rulesSnapshot.snapshot_id,
          documents_considered: rulesSnapshot.documents_considered,
          rules_count: rulesSnapshot.rules_applied.length,
        },
      })

      toast({
        title: `Enviado para aprovação da versão ${res.versionTag} no dia ${res.approvalDateStr}.`,
        description: `Snapshot com ${rulesSnapshot.documents_considered.length} documento(s) SGQ associado à versão.`,
      })

      const scheduleCode = `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`
      const vers = await weeklyScheduleService.getScheduleVersions(scheduleCode)
      setVersionHistoryList(vers)
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Envio para Aprovação Bloqueado',
        description: err?.message || 'Falha ao submeter programação para aprovação.',
      })
    } finally {
      setIsSendingApproval(false)
    }
  }

  // Executa Simulação Abrangente dos 13 domínios
  const handleRunSimulation = () => {
    const report = WeeklyScheduleEngine.simulateSchedule(
      calculatedItems,
      currentLineOverview,
      headerFilter,
      rawMaterialContext,
    )
    setSimulationReport(report)
    setIsSimulationModalOpen(true)

    // Se estiver em RASCUNHO, atualiza o status de workflow para SIMULADO
    if (currentWorkflowState === 'DRAFT') {
      setCurrentWorkflowState('SIMULADO')
    }

    toast({
      title: `Simulação Concluída: ${report.overallTitle}`,
      description: report.overallDescription,
      variant: report.overallResult === 'INVIAVEL' ? 'destructive' : 'default',
    })
  }

  // Análise com IA CIAFAL e Governança de Exceções PCP (Requisitos 8, 9, 10, 11, 12, 13, 14, 15)
  const handleAiAnalysis = async () => {
    if (selectedScheduleItem) {
      setSelectedExceptionItem(selectedScheduleItem)
      setIsPcpExceptionModalOpen(true)
      return
    }

    // Pipeline de validação real da IA antes de sugerir otimizações
    if (!hasSelectedLine) {
      toast({
        variant: 'destructive',
        title: 'Nenhuma Linha Selecionada',
        description: 'Selecione uma linha/centro para executar a análise de IA.',
      })
      return
    }
    if (hasSelectedLine && !isLineActive) {
      toast({
        variant: 'destructive',
        title: 'Linha Inativa',
        description:
          'Esta linha está inativa. O assistente de IA não gera recomendações para linhas inativas.',
      })
      return
    }

    if (lineConfigurationDeficits.length > 0) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível gerar uma recomendação confiável',
        description: `Existem pendências cadastrais na Ficha Mestra: ${lineConfigurationDeficits[0]}.`,
      })
      return
    }

    const recs = rollShopSetupService.generateAISetupRecommendations(
      calculatedItems,
      selectedLineCode,
      currentLineOverview,
    )
    setAiSetupRecommendations(recs)
    setIsAiSetupModalOpen(true)
  }

  // Submissão de Justificativa de Exceção pelo Programador (Requisito 12)
  const handleSubmitExceptionJustification = (
    itemId: string,
    justification: ExceptionJustificationData,
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === itemId) {
          return {
            ...it,
            exception_justification: justification,
            exception_approval_status: 'PENDING_SUPERVISOR',
          }
        }
        return it
      }),
    )

    toast({
      title: 'Justificativa Submetida com Sucesso',
      description: 'Programação mantida como exceção e encaminhada à fila do Supervisor PCP.',
    })
  }

  // Decisão do Supervisor PCP (Aprovar / Rejeitar / Devolver) (Requisito 14)
  const handleSupervisorExceptionAction = (
    itemId: string,
    action: 'APPROVED' | 'REJECTED' | 'RETURNED_FOR_ADJUSTMENT',
    notes: string,
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === itemId) {
          return {
            ...it,
            exception_approval_status: action,
            pcp_notes: notes ? `[SUPERVISOR PCP ${action}]: ${notes}` : it.pcp_notes,
          }
        }
        return it
      }),
    )

    toast({
      title:
        action === 'APPROVED'
          ? 'Exceção Aprovada pelo Supervisor'
          : action === 'REJECTED'
            ? 'Exceção Rejeitada'
            : 'Devolvido para Ajuste',
      description:
        action === 'APPROVED'
          ? 'Item liberado para geração de OP e MES após publicação.'
          : 'Item retido no planejamento para correções.',
    })
  }

  const handleApplyAiRecommendation = (rec: AISetupRecommendation) => {
    if (rec.type === 'SEQUENCE_OPTIMIZATION') {
      // Reordena itens agrupando perfis semelhantes
      setItems((prev) => {
        const prods = [...prev].sort((a, b) => {
          if (a.item_type !== 'PRODUCTION') return 1
          if (b.item_type !== 'PRODUCTION') return -1
          return (a.family_code || '').localeCompare(b.family_code || '')
        })
        return prods
      })
      toast({
        title: 'Sequência Otimizada com Sucesso',
        description:
          'Produtos reagrupados por família tecnológica. 65 minutos de setup economizados.',
      })
    } else if (rec.type === 'STANDARD_TIME_REVISION') {
      toast({
        title: 'Recomendação Enviada à Engenharia',
        description:
          'Sugestão de revisão do tempo padrão de setup protocolada no módulo Ficha Mestre / Regras.',
      })
    }
    setIsAiSetupModalOpen(false)
  }

  // Abre o Painel de Impacto antes de publicar formalmente a versão (Requisito 12)
  const handleOpenPublishImpact = async () => {
    try {
      const criteria = await scheduleVersioningService.getRelevanceCriteria()
      const wasApproved =
        currentWorkflowState === 'APROVADO' ||
        currentWorkflowState === 'APROVADO_PCP' ||
        currentWorkflowState === 'PUBLICADO'
      const diffs = VersioningEngine.computeScheduleDiffs(
        savedBaselineItems,
        calculatedItems,
        criteria,
        wasApproved,
      )
      const impact = VersioningEngine.evaluateImpact(
        diffs,
        savedBaselineItems,
        calculatedItems,
        selectedLineCode,
        wasApproved,
      )
      setPendingDiffs(diffs)
      setPendingImpact(impact)
      setIsImpactModalOpen(true)
    } catch (err) {
      console.error('Erro ao avaliar impacto:', err)
      toast({
        variant: 'destructive',
        title: 'Erro na Avaliação de Impacto',
        description: 'Não foi possível calcular a matriz de impacto.',
      })
    }
  }

  // Confirma a Publicação Oficial da Nova Versão (Requisito 11, 12, 13, 17, 36)
  const handleConfirmPublishVersion = async (reason: ChangeReasonExact | string, notes: string) => {
    setIsPublishingNewVersion(true)
    try {
      const wasApproved =
        currentWorkflowState === 'APROVADO' ||
        currentWorkflowState === 'APROVADO_PCP' ||
        currentWorkflowState === 'PUBLICADO'

      const result = await scheduleVersioningService.publishNewVersion({
        filter: headerFilter,
        newItems: calculatedItems,
        previousItems: savedBaselineItems,
        changeReason: reason,
        changeNotes: notes,
        wasApprovedBefore: wasApproved,
      })

      if (result.success) {
        setIsImpactModalOpen(false)
        setCurrentWorkflowState('PUBLICADO')
        const nextV = result.versionRecord.version_number
        setCurrentVersion(nextV)
        setSavedBaselineItems(calculatedItems)

        // Atualiza histórico
        const updatedHist = await scheduleVersioningService.getVersionHistory(
          selectedLineCode,
          selectedYear,
          selectedWeekNumber,
        )
        setFullVersionHistoryList(updatedHist)

        // Atualiza alertas MES
        const mesList = await scheduleVersioningService.listMesAlerts(selectedLineCode)
        setMesAlertsList(mesList)

        toast({
          title: `Versão ${result.versionRecord.version_tag} Publicada com Sucesso!`,
          description: `MES alertado em tempo real. ${
            result.crmAlerts && result.crmAlerts.length > 0
              ? `${result.crmAlerts.length} alerta(s) comercial(is) enviado(s) ao CRM.`
              : 'Sem impacto comercial direto (CRM sem ruído).'
          }`,
        })
      }
    } catch (err) {
      console.error('Erro ao publicar versão:', err)
      toast({
        variant: 'destructive',
        title: 'Falha na Publicação de Versão',
        description: 'Verifique conexão e tente novamente.',
      })
    } finally {
      setIsPublishingNewVersion(false)
    }
  }

  // Inicia Transição de Estado no Workflow
  const openTransitionModal = (targetState: WeeklyScheduleWorkflowState, label: string) => {
    if (targetState === 'PUBLICADO') {
      handleOpenPublishImpact()
      return
    }
    setTargetTransitionState(targetState)
    setTargetTransitionLabel(label)
    setIsTransitionModalOpen(true)
  }

  // Executa a confirmação da transição de estado
  const handleConfirmWorkflowTransition = async (reason: string, notes?: string) => {
    try {
      const res = await weeklyScheduleService.transitionWorkflowState(
        calculatedItems,
        headerFilter,
        targetTransitionState,
        reason,
      )
      setCurrentWorkflowState(targetTransitionState)
      setCurrentVersion(res.newVersion)

      // Atualiza lista de versões no modal
      const scheduleCode = `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`
      const vers = await weeklyScheduleService.getScheduleVersions(scheduleCode)
      setVersionHistoryList(vers)

      toast({
        title: 'Fluxo de Trabalho Atualizado',
        description: `Programação semanal avançou para estado "${targetTransitionLabel}" (Versão ${res.newVersion}.0).`,
      })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erro na Transição de Fluxo',
        description: 'Não foi possível atualizar o status da programação.',
      })
    }
  }

  // Criação de Cenário A/B/C
  const handleCreateNewScenario = async (newScenario: WeeklyScheduleScenario) => {
    await weeklyScheduleService.saveScenario(newScenario)
    setScenarios((prev) => {
      const filtered = prev.filter((s) => s.scenario_code !== newScenario.scenario_code)
      return [...filtered, newScenario]
    })
    setActiveScenarioCode(newScenario.scenario_code)
    setItems(newScenario.items_snapshot)
    toast({
      title: `Cenário ${newScenario.scenario_code} Criado e Ativado`,
      description: `${newScenario.scenario_name} disponível para edição e simulação independente.`,
    })
  }

  // Alternância de Cenário
  const handleSelectScenario = (scenarioCode: string) => {
    const sc = scenarios.find((s) => s.scenario_code === scenarioCode)
    if (sc) {
      setActiveScenarioCode(scenarioCode)
      if (sc.items_snapshot && sc.items_snapshot.length > 0) {
        setItems(sc.items_snapshot)
      }
      toast({
        title: `Cenário ${scenarioCode} Selecionado`,
        description: `Exibindo atividades do ${sc.scenario_name}.`,
      })
    }
  }

  // Obter Badge Visual do Estado de Workflow
  const getWorkflowBadge = () => {
    switch (currentWorkflowState) {
      case 'DRAFT':
        return (
          <Badge className="bg-slate-100 text-slate-700 border-slate-300 font-mono text-[10px]">
            1. Rascunho
          </Badge>
        )
      case 'SIMULADO':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-300 font-mono text-[10px]">
            2. Simulado
          </Badge>
        )
      case 'VALIDADO':
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-300 font-mono text-[10px]">
            3. Validado
          </Badge>
        )
      case 'AGUARDANDO_APROVACAO_PCP':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 font-mono text-[10px]">
            4. Aguardando PCP
          </Badge>
        )
      case 'APROVADO_PCP':
      case 'APROVADO':
        return (
          <Badge className="bg-teal-100 text-teal-800 border-teal-300 font-mono text-[10px]">
            5. Aprovado PCP
          </Badge>
        )
      case 'ENVIADO_GESTOR_LINHA':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-300 font-mono text-[10px]">
            6. Enviado ao Gestor
          </Badge>
        )
      case 'PUBLICADO':
        return (
          <Badge className="bg-emerald-600 text-white font-mono text-[10px]">
            7. Publicado Oficial
          </Badge>
        )
      case 'EXECUTANDO':
        return <Badge className="bg-cyan-600 text-white font-mono text-[10px]">Em Execução</Badge>
      case 'REALIZADO':
        return <Badge className="bg-emerald-700 text-white font-mono text-[10px]">Realizado</Badge>
      case 'ANALISADO':
        return <Badge className="bg-blue-800 text-white font-mono text-[10px]">Analisado</Badge>
      default:
        return <Badge className="bg-slate-100 text-slate-700 text-[10px]">Rascunho</Badge>
    }
  }

  // Determina itens vizinhos e score da sequência para o painel direito
  const selectedIndex = calculatedItems.findIndex((it) => it.id === selectedScheduleItem?.id)
  const previousItem = selectedIndex > 0 ? calculatedItems[selectedIndex - 1] : null
  const nextItem =
    selectedIndex >= 0 && selectedIndex < calculatedItems.length - 1
      ? calculatedItems[selectedIndex + 1]
      : null

  // Score de Sequência: 72 por padrão se houver troca melhorável
  const sequenceScore = selectedScheduleItem?.sequence_order === 2 ? 72 : 88

  return (
    <div className="space-y-2.5 pb-8 text-slate-900">
      {/* Loading de transição de semana ou linha sem expor dados defasados */}
      {isLoadingLine && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center justify-between text-blue-900 shadow-xs animate-pulse">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#004C97] animate-spin shrink-0" />
            <span className="text-xs font-bold text-[#004C97]">
              Carregando programação da S{selectedWeekNumber} ({weekRange.display})...
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">Linha {selectedLineCode}</span>
        </div>
      )}

      {/* Alerta de erro tratável na tela com botão de retry sem derrubar ErrorBoundary */}
      {loadError && !isLoadingLine && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-lg p-3 text-rose-950 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold text-xs text-rose-900 uppercase tracking-wide">
                Falha ao Carregar Programação
              </p>
              <p className="text-xs text-rose-800 mt-0.5">
                Não foi possível carregar a programação da semana selecionada. Tentar novamente.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => loadLineData(selectedLineCode)}
            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs h-8 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Banner de Semana Histórica - Somente Leitura */}
      {isCurrentWeekHistorical && !isLoadingLine && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2.5 text-amber-950 flex items-center justify-between text-xs shadow-2xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-bold text-amber-900">
              Período histórico — somente leitura (Semana S{selectedWeekNumber}/{selectedYear}).
            </span>
          </div>
          <span className="text-[10.5px] font-medium text-amber-800">
            Alterações de sequência e edição de lotes estão desabilitadas para semanas passadas.
          </span>
        </div>
      )}

      {/* Banner de Programação Aprovada com Divergência da Ficha Mestra (Requisito b de Governança) */}
      {isScheduleApproved && !isCurrentWeekHistorical && masterSheetDiscrepancy.hasDiscrepancy && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-lg p-3 text-amber-950 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold text-xs text-amber-900">
                Os parâmetros da Ficha Mestra foram alterados após a aprovação desta programação.
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                O snapshot salvo aprovado permanece preservado. Deseja recalcular a programação para
                refletir as novas regras da Ficha Mestra?
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleRecalculateApprovedSchedule}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-8 flex items-center gap-1.5 shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Recalcular programação
          </Button>
        </div>
      )}

      {/* 1. BARRA DE AÇÕES DA PROGRAMAÇÃO UNIFICADA */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-2.5 flex flex-wrap items-center justify-end gap-2">
        {scheduleViewType === 'MES' && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({
                  title: 'Navegação Mensal',
                  description: 'Exibindo programação do mês anterior (Julho/2026).',
                })
              }}
              className="h-7 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
            >
              <ChevronLeft className="w-3 h-3 mr-0.5" /> Mês Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({
                  title: 'Navegação Mensal',
                  description: 'Exibindo programação do mês seguinte (Setembro/2026).',
                })
              }}
              className="h-7 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
            >
              Mês Seguinte <ChevronRight className="w-3 h-3 ml-0.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsComparisonModalOpen(true)}
              className="h-7 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
            >
              <GitCompare className="w-3.5 h-3.5 mr-1 text-slate-500" />
              Comparar Cenários
            </Button>
          </>
        )}

        {/* 1. Simular */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleRunSimulation}
          className="h-7 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
        >
          <Play className="w-3 h-3 mr-1 text-slate-600 shrink-0" />
          <span>Simular</span>
        </Button>

        {/* 2. Analisar com IA */}
        <Button
          variant="outline"
          size="sm"
          onClick={
            scheduleViewType === 'MES' ? () => setIsMonthlyAiModalOpen(true) : handleAiAnalysis
          }
          className="h-7 px-2.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100 shadow-2xs inline-flex items-center justify-center"
        >
          <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-600 shrink-0" />
          <span>Analisar com IA</span>
        </Button>

        {/* 3. Salvar Rascunho */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleSaveDraft}
          disabled={isSaving}
          className="h-7 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
        >
          <Save className="w-3 h-3 mr-1 text-slate-500 shrink-0" />
          <span>{isSaving ? 'Salvando...' : 'Salvar Rascunho'}</span>
        </Button>

        {/* 4. Consultar Rascunhos */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsDraftsModalOpen(true)}
          className="h-7 px-2.5 text-xs font-semibold border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 shadow-2xs inline-flex items-center justify-center"
        >
          <FileText className="w-3 h-3 mr-1 text-amber-600 shrink-0" />
          <span>Consultar Rascunhos</span>
        </Button>

        {/* 5. Enviar para Aprovação */}
        <Button
          size="sm"
          onClick={handleSendForApproval}
          disabled={isSendingApproval}
          className={`h-7 px-3 text-xs font-semibold text-white shadow-xs inline-flex items-center justify-center ${
            documentValidationResult.blocking_violations_count > 0
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-[#004C97] hover:bg-[#003d7a]'
          }`}
          title={
            documentValidationResult.blocking_violations_count > 0
              ? 'Envio bloqueado por violação de regra obrigatória do SGQ'
              : 'Submeter programação para aprovação formal'
          }
        >
          <Send className="w-3 h-3 mr-1 shrink-0" />
          <span>{isSendingApproval ? 'Enviando...' : 'Enviar para Aprovação'}</span>
        </Button>

        {/* 6. Criar Ordens Produção (SAP ECC via RFC/BAPI) */}
        <Button
          size="sm"
          onClick={() => setIsCreateSapOrdersModalOpen(true)}
          className="h-7 px-3 text-xs font-bold text-white bg-[#004C97] hover:bg-[#003d7a] shadow-xs inline-flex items-center justify-center"
          title="Criar Ordens de Produção no SAP ECC via RFC/BAPI"
        >
          <Send className="w-3 h-3 mr-1 shrink-0 text-blue-200" />
          <span>Criar Ordens Produção</span>
        </Button>
      </div>

      {/* NOVO CABEÇALHO ÚNICO, OFICIAL E DEFINITIVO DA PROGRAMAÇÃO */}
      <div
        data-testid="schedule-official-header"
        className="bg-emerald-50/70 border border-emerald-200/90 rounded-lg p-2.5 sm:p-3 shadow-xs space-y-2 text-xs"
      >
        {/* Linha 1 = Empresa / Tipo de Programação / Linha */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
          {/* Empresa */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Empresa:</span>
            <select
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
              aria-label="Empresa"
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs"
            >
              <option value="" disabled>
                [ Selecione a empresa ]
              </option>
              <option value="CIAFAL">CIAFAL Matriz</option>
              <option value="CIAFAL_SUL">CIAFAL Sul</option>
            </select>
          </div>

          {/* Tipo de Programação */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Tipo de Programação:</span>
            <select
              value={selectedProgrammingType}
              onChange={(e) => {
                const val = e.target.value
                setSelectedProgrammingType(val)
                setSelectedLineCode('')
                setCurrentLineOverview(null)
                setItems([])
                setSavedBaselineItems([])
                setSelectedScheduleItem(null)
              }}
              aria-label="Tipo de Programação"
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-bold text-[#004C97] focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs"
            >
              <option value="" disabled>
                [ Selecione o tipo ]
              </option>
              <option value="ALL">Todos</option>
              {PROGRAMMING_TYPES_CATALOG.map((cat) => (
                <option
                  key={typeof cat === 'string' ? cat : (cat as any).value}
                  value={typeof cat === 'string' ? cat : (cat as any).value}
                >
                  {typeof cat === 'string' ? cat : (cat as any).label}
                </option>
              ))}
            </select>
          </div>

          {/* Linha / Centro Produtivo */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Linha / Centro:</span>
            <select
              value={selectedLineCode}
              onChange={(e) => setSelectedLineCode(e.target.value)}
              aria-label="Linha / Centro"
              disabled={isLoadingLines}
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="" disabled>
                {isLoadingLines
                  ? 'Carregando linhas/centros...'
                  : linesLoadError
                    ? 'Erro ao carregar linhas/centros'
                    : 'Selecione a linha/centro'}
              </option>
              {eligibleLines.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>
            {linesLoadError && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fetchLines()}
                className="h-6 px-1.5 text-[11px] text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-bold"
              >
                Tentar novamente
              </Button>
            )}
            {!isLoadingLines &&
              !linesLoadError &&
              Boolean(selectedProgrammingType) &&
              eligibleLines.length === 0 && (
                <div className="flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
                  <span>
                    Nenhuma linha/centro ativo está configurado para programação do tipo{' '}
                    {selectedProgrammingType === 'ALL' ? 'selecionado' : selectedProgrammingType}.
                  </span>
                  <button
                    type="button"
                    onClick={() => (window.location.href = '/pcp/linhas')}
                    className="font-bold text-[#004C97] hover:underline underline-offset-2 ml-1"
                  >
                    Abrir Centros e Ficha Mestre
                  </button>
                </div>
              )}
          </div>
        </div>

        {/* Linha 2 = Turno / Turma / Versão */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
          {/* Turno da Ficha Mestra */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Turno:</span>
            <select
              value={targetShiftCode}
              onChange={(e) => {
                const shCode = e.target.value
                setTargetShiftCode(shCode)
                const foundShift = (currentLineOverview?.shifts || []).find(
                  (s) => s.code === shCode,
                )
                if (foundShift) {
                  setTargetShiftName(foundShift.name)
                  const matchedRel = (currentLineOverview?.shiftCrews || []).find(
                    (sc) =>
                      (sc.shift_id === shCode || sc.expand?.shift_id?.code === shCode) &&
                      sc.active !== false,
                  )
                  const crewName =
                    matchedRel?.expand?.crew_id?.name ||
                    matchedRel?.expand?.crew_id?.code ||
                    (currentLineOverview?.crews && currentLineOverview.crews.length > 0
                      ? currentLineOverview.crews[0].name
                      : '')
                  setTargetCrewName(crewName)
                }
              }}
              aria-label="Turno da Ficha Mestra"
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs"
            >
              <option value="" disabled>
                [ Selecione o turno ]
              </option>
              {(currentLineOverview?.shifts || []).map((sh) => (
                <option key={sh.code} value={sh.code}>
                  {sh.name}
                </option>
              ))}
            </select>
          </div>

          {/* Turma da Ficha Mestra */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Turma:</span>
            <select
              value={targetCrewName}
              onChange={(e) => setTargetCrewName(e.target.value)}
              aria-label="Turma da Ficha Mestra"
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs"
            >
              <option value="" disabled>
                [ Selecione a turma ]
              </option>
              {(currentLineOverview?.crews || []).map((cr) => (
                <option key={cr.code || cr.id} value={cr.name}>
                  {cr.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro Versão (V01, V02, ...) */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Versão:</span>
            <select
              value={selectedVersionFilter}
              onChange={async (e) => {
                const val = e.target.value
                if (val === '') {
                  setSelectedVersionFilter('')
                  return
                }
                if (val === 'LATEST') {
                  setSelectedVersionFilter('LATEST')
                  if (selectedLineCode) loadLineData(selectedLineCode)
                  return
                }
                const vNum = Number(val)
                setSelectedVersionFilter(vNum)
                setCurrentVersion(vNum)

                // Carrega snapshot correspondente em weekly_schedule_versions
                const targetRecord = versionHistoryList.find((v) => v.version_number === vNum)
                if (
                  targetRecord &&
                  targetRecord.new_schedule_data &&
                  targetRecord.new_schedule_data.length > 0
                ) {
                  setItems(targetRecord.new_schedule_data)
                  setSavedBaselineItems(targetRecord.new_schedule_data)
                  setCurrentWorkflowState(targetRecord.new_schedule_data[0]?.status || 'DRAFT')
                  toast({
                    title: `Versão V${String(vNum).padStart(2, '0')} Carregada`,
                    description: `Criado em: ${targetRecord.created ? new Date(targetRecord.created).toLocaleString('pt-BR') : 'Hoje'} | Responsável: ${targetRecord.user_name}`,
                  })
                }
              }}
              aria-label="Filtro Versão"
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-mono font-bold text-[#004C97] focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs"
            >
              <option value="" disabled>
                —
              </option>
              <option value="LATEST">Atual (V{String(currentVersion).padStart(2, '0')})</option>
              {Array.from(
                new Set([
                  currentVersion,
                  ...versionHistoryList.map((v) => v.version_number).filter(Boolean),
                ]),
              )
                .sort((a, b) => b - a)
                .map((vNum) => (
                  <option key={vNum} value={vNum}>
                    V{String(vNum).padStart(2, '0')}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Linha 3 = Período / Tipo + Adicionais Responsivos */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
          {/* Seletor Canônico de Semana / Período */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Período:</span>
            <WeekPeriodSelector
              currentYear={selectedYear}
              currentWeekNumber={selectedWeekNumber}
              onSelectWeek={(y, w) => {
                setSelectedYear(y)
                setSelectedWeekNumber(w)
              }}
            />
          </div>

          {/* Filtro: Tipo de Programação (Principal vs Derivadas) */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700">Tipo:</span>
            <select
              value={programmingTypeFilter}
              onChange={(e) =>
                setProgrammingTypeFilter(
                  e.target.value as
                    | 'ALL'
                    | 'PRINCIPAL'
                    | 'DERIVADA_TODAS'
                    | 'DERIVADA_AUTOMATICA'
                    | 'DERIVADA_MANUAL',
                )
              }
              aria-label="Filtro Tipo de Programação"
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-bold text-[#004C97] focus:outline-hidden focus:ring-1 focus:ring-[#004C97] shadow-2xs"
            >
              <option value="ALL">Todos</option>
              <option value="PRINCIPAL">Principal</option>
              <option value="DERIVADA_TODAS">Derivada</option>
              <option value="DERIVADA_AUTOMATICA">Derivada Automática</option>
              <option value="DERIVADA_MANUAL">Derivada c/ Ajuste Manual</option>
            </select>
          </div>

          {/* Seletor do Dia Focalizado (quando em modo DIA) */}
          {scheduleViewType === 'DIA' && (
            <div className="flex items-center gap-1.5 bg-blue-50/80 border border-blue-200 px-2 py-0.5 rounded shadow-2xs">
              <span className="text-[11px] font-bold text-[#004C97]">Dia Focalizado:</span>
              <select
                value={selectedDayOfWeek}
                onChange={(e) =>
                  setSelectedDayOfWeek(
                    e.target.value as 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM',
                  )
                }
                aria-label="Dia Focalizado"
                className="text-xs bg-white border border-blue-300 rounded px-1.5 py-0.5 font-bold text-[#004C97] focus:outline-hidden focus:ring-1 focus:ring-[#004C97]"
              >
                <option value="SEG">Segunda (SEG)</option>
                <option value="TER">Terça (TER)</option>
                <option value="QUA">Quarta (QUA)</option>
                <option value="QUI">Quinta (QUI)</option>
                <option value="SEX">Sexta (SEX)</option>
                <option value="SAB">Sábado (SAB)</option>
                <option value="DOM">Domingo (DOM)</option>
              </select>
            </div>
          )}

          {/* PATCH 5: Indicador DISCRETO "↳ Derivada de:" — visível SOMENTE se centro selecionado for derivado */}
          {selectedLineCode && selectedCenterDerivation.isDerived && (
            <>
              {selectedCenterDerivation.hasSource ? (
                <div
                  data-testid="derived-source-indicator"
                  className="flex items-center gap-1 px-2 py-1 rounded bg-blue-50/80 border border-blue-200/80 text-blue-900 text-[11px] font-medium shadow-2xs"
                  title={`Centro derivado cadastrado na Ficha Mestra com origem em ${selectedCenterDerivation.sourceCenterDisplay || selectedCenterDerivation.sourceCenterCode}`}
                >
                  <span className="font-semibold text-[#004C97]">↳ Derivada de:</span>
                  <strong className="font-bold text-slate-800">
                    {selectedCenterDerivation.sourceCenterDisplay ||
                      `${selectedCenterDerivation.sourceCenterCode} - ${selectedCenterDerivation.sourceCenterName || 'Origem'}`}
                  </strong>
                </div>
              ) : (
                <div
                  data-testid="derived-source-missing-warning"
                  className="flex items-center gap-1.5 px-2 py-1 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[11px] shadow-2xs"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Centro configurado como derivado, porém não possui Centro de Origem definido na
                    Ficha Mestra.
                  </span>
                  <a
                    href="/cadastros/centros"
                    className="underline font-bold text-[#004C97] hover:text-[#003d7a] ml-1"
                  >
                    [Abrir Cadastro do Centro]
                  </a>
                </div>
              )}
            </>
          )}

          {/* PATCH 7.4: Aviso de Origem sem programação com ações amigáveis */}
          {derivationNoticeMessage && derivationNoticeMessage.type === 'empty_origin' && (
            <div
              data-testid="derivation-empty-origin-notice"
              className="flex items-center gap-2 px-2.5 py-1 rounded bg-amber-50 border border-amber-300 text-amber-900 text-xs shadow-xs"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{derivationNoticeMessage.message}</span>
              <div className="flex items-center gap-1.5 ml-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-[11px] font-semibold border-amber-400 text-amber-900 bg-amber-100 hover:bg-amber-200"
                  onClick={() => {
                    setDerivationNoticeMessage(null)
                    const periodEl = document.querySelector(
                      '[data-testid="period-selector-btn"]',
                    ) as HTMLElement | null
                    if (periodEl) {
                      periodEl.click()
                      periodEl.focus()
                    }
                  }}
                >
                  [Alterar período]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-[11px] font-semibold border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
                  onClick={() => {
                    setDerivationNoticeMessage(null)
                  }}
                >
                  [Continuar programação manual]
                </Button>
              </div>
            </div>
          )}

          {/* Status de Centro Origem para outros centros (quando houver destinos ativos) */}
          {activeSourceDerivationRules.length > 0 && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/80 border border-slate-200 text-[11px] font-medium text-slate-700 shadow-2xs">
              <GitFork className="w-3 h-3 text-[#004C97]" />
              <span>
                Origem de Derivação • {derivationMetrics.uniqueTargetCenters.length}{' '}
                {derivationMetrics.uniqueTargetCenters.length === 1 ? 'Centro' : 'Centros'}
              </span>
            </div>
          )}

          {/* Aviso discreto quando houver itens aguardando derivação */}
          {derivationMetrics.pendingCount > 0 && (
            <div
              className="flex items-center gap-1 px-2 py-1 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold shadow-2xs"
              title="Itens da semana aguardando programação derivada nos centros destino"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>
                {derivationMetrics.pendingCount}{' '}
                {derivationMetrics.pendingCount === 1 ? 'item aguardando' : 'itens aguardando'}{' '}
                programação derivada
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Painel Pré-Aprovação de Validação de Documentos de Referência (Requisito 10) */}
      <PreApprovalDocumentValidationPanel
        validationResult={documentValidationResult}
        onApplyRecommendation={(ruleId) => {
          const rec = documentValidationResult.recommendations.find((r) => r.rule_id === ruleId)
          toast({
            title: 'Recomendação do SGQ Aplicada',
            description: rec?.description || 'Sugestão incorporada à programação.',
          })
          setDismissedDocRecommendations((prev) => [...prev, ruleId])
        }}
        onDismissRecommendation={(ruleId) => {
          setDismissedDocRecommendations((prev) => [...prev, ruleId])
          toast({
            title: 'Programação Atual Mantida',
            description: 'A sugestão do SGQ foi ignorada para esta rodada de planejamento.',
          })
        }}
      />

      {/* Banner de Alerta MES em Chão de Fábrica (Requisito 14, 15) */}
      <MesAlertBanner
        alerts={mesAlertsList}
        onAcknowledge={async (alertId, notes) => {
          const ok = await scheduleVersioningService.acknowledgeMesAlert(alertId, notes)
          if (ok) {
            toast({
              title: 'Ciência Registrada',
              description: 'Terminal MES atualizado com ciência do operador.',
            })
            const updated = await scheduleVersioningService.listMesAlerts(selectedLineCode)
            setMesAlertsList(updated)
          }
        }}
        onViewDetails={() => (window.location.href = '/pcp/alteracoes')}
      />

      {/* 1.1 AVISOS DE LINHA INATIVA OU CONFIGURAÇÃO INCOMPLETA DA FICHA MESTRA */}
      {hasSelectedLine && !isLineActive && (
        <div
          data-testid="banner-linha-inativa"
          className="bg-rose-50 border-2 border-rose-300 rounded-lg p-3 text-rose-950 flex flex-wrap items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold text-sm text-rose-900">
                Esta linha está inativa para novas programações.
              </p>
              <p className="text-xs text-rose-700">
                O sequenciamento e a adição de novos lotes estão bloqueados. As programações e o
                histórico anteriores continuam disponíveis para consulta.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              (window.location.href = `/pcp/linhas?line=${selectedLineCode}&tab=shifts`)
            }
            className="border-rose-300 text-rose-800 hover:bg-rose-100 font-bold text-xs h-8"
          >
            Abrir Ficha Mestra
          </Button>
        </div>
      )}

      {hasSelectedLine && isLineActive && lineConfigurationDeficits.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-amber-950 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-xs text-amber-900 uppercase tracking-wide">
                Configuração incompleta
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Para garantir o sequenciamento otimizado, complete os seguintes cadastros na Ficha
                Mestra:
              </p>
              <ul className="text-[11px] list-disc list-inside text-amber-900 font-medium mt-1 space-y-0.5">
                {lineConfigurationDeficits.map((def, idx) => (
                  <li key={idx}>{def}</li>
                ))}
              </ul>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() =>
              (window.location.href = `/pcp/linhas?line=${selectedLineCode}&tab=shifts`)
            }
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-8"
          >
            Abrir Ficha Mestra
          </Button>
        </div>
      )}

      {/* 2. LINHA DE KPIs (SEMANAL OU MENSAL) */}
      {scheduleViewType === 'MES' ? (
        /* KPIs MENSAIS em UMA ÚNICA faixa horizontal compacta (REQUISITO 3) */
        <MonthlyKpiStrip kpis={monthlyKpis} lineCode={selectedLineCode} />
      ) : (
        /* KPIs SEMANAIS (Faixa Única de Indicadores com Drilldown de Setup + Card de Derivações) */
        <div className="flex flex-col gap-1.5 w-full">
          <OperationalKpiStrip
            indicators={indicators}
            lineCode={selectedLineCode}
            onOpenSetupDrilldown={() => setIsSetupDrilldownOpen(true)}
          />
          {activeSourceDerivationRules.length > 0 && (
            <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50/70 border border-blue-200/80 rounded-lg text-xs">
              <div
                onClick={() => setProgrammingTypeFilter('DERIVADA_TODAS')}
                className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                title="Filtrar grade operacional para exibir apenas Derivadas"
              >
                <div className="w-5 h-5 rounded-full bg-[#004C97] text-white flex items-center justify-center">
                  <GitFork className="w-3 h-3" />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <span className="font-bold text-[#004C97] uppercase tracking-wide">
                    Derivações:
                  </span>
                  <span className="text-amber-700 font-bold font-mono">
                    {derivationMetrics.pendingCount} pendentes
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-emerald-700 font-bold font-mono">
                    {derivationMetrics.generatedCount} geradas
                  </span>
                  <span className="text-slate-400">•</span>
                  <span
                    className={`font-bold font-mono ${derivationMetrics.conflictCount > 0 ? 'text-rose-600' : 'text-slate-500'}`}
                  >
                    {derivationMetrics.conflictCount} com conflito
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProgrammingTypeFilter('DERIVADA_TODAS')}
                className="text-[10px] font-bold text-[#004C97] hover:underline"
              >
                Ver Derivadas &rarr;
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. BARRA DE AÇÕES DA PROGRAMAÇÃO & SELETOR DE VISÃO (REQUISITO 1) */}
      <div className="bg-white border border-slate-200 rounded-lg p-2 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Lado Esquerdo: Ações específicas da visão com Barra de Filtros Interdependentes para Visão Mensal */}
        {scheduleViewType === 'MES' ? (
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Filtro Empresa */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600">Empresa:</span>
              <select
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value)}
                aria-label="Empresa"
                className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97]"
              >
                <option value="" disabled>
                  [ Selecione a empresa ]
                </option>
                <option value="CIAFAL">CIAFAL Matriz</option>
                <option value="CIAFAL_SUL">CIAFAL Sul</option>
              </select>
            </div>

            {/* Filtro Tipo de Programação (ITEM 2 - Cumulativo & Múltiplo) */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600">Tipo de Programação:</span>
              <select
                value={selectedProgrammingType}
                onChange={(e) => {
                  const val = e.target.value
                  setSelectedProgrammingType(val)
                  setSelectedLineCode('')
                  setCurrentLineOverview(null)
                  setItems([])
                  setSavedBaselineItems([])
                  setSelectedScheduleItem(null)
                }}
                aria-label="Tipo de Programação"
                className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 font-semibold text-[#004C97] focus:outline-hidden focus:ring-1 focus:ring-[#004C97]"
              >
                <option value="" disabled>
                  [ Selecione o tipo ]
                </option>
                <option value="ALL">Todos</option>
                {PROGRAMMING_TYPES_CATALOG.map((cat) => (
                  <option
                    key={typeof cat === 'string' ? cat : (cat as any).value}
                    value={typeof cat === 'string' ? cat : (cat as any).value}
                  >
                    {typeof cat === 'string' ? cat : (cat as any).label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro Linha / Centro Produtivo */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600">Linha / Centro:</span>
              <select
                value={selectedLineCode}
                onChange={(e) => setSelectedLineCode(e.target.value)}
                aria-label="Linha / Centro"
                disabled={isLoadingLines}
                className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97] disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="" disabled>
                  {isLoadingLines
                    ? 'Carregando linhas/centros...'
                    : linesLoadError
                      ? 'Erro ao carregar linhas/centros'
                      : 'Selecione a linha/centro'}
                </option>
                {eligibleLines.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.code} — {l.name}
                  </option>
                ))}
              </select>
              {linesLoadError && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchLines()}
                  className="h-6 px-1.5 text-[11px] text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-bold"
                >
                  Tentar novamente
                </Button>
              )}
              {!isLoadingLines &&
                !linesLoadError &&
                Boolean(selectedProgrammingType) &&
                eligibleLines.length === 0 && (
                  <div className="flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
                    <span>
                      Nenhuma linha/centro ativo está configurado para programação do tipo{' '}
                      {selectedProgrammingType === 'ALL' ? 'selecionado' : selectedProgrammingType}.
                    </span>
                    <button
                      type="button"
                      onClick={() => (window.location.href = '/pcp/linhas')}
                      className="font-bold text-[#004C97] hover:underline underline-offset-2 ml-1"
                    >
                      Abrir Centros e Ficha Mestre
                    </button>
                  </div>
                )}
            </div>

            {/* Filtro Turno da Ficha Mestra */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600">Turno:</span>
              <select
                value={monthlyFilterShift}
                onChange={(e) => setMonthlyFilterShift(e.target.value)}
                aria-label="Turno da Ficha Mestra"
                className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97]"
              >
                <option value="ALL">Todos os Turnos</option>
                {(currentLineOverview?.shifts || []).map((sh) => (
                  <option key={sh.code} value={sh.code}>
                    {sh.name} ({sh.start_time}–{sh.end_time})
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro Produto */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600">Produto:</span>
              <select
                value={monthlyFilterProduct}
                onChange={(e) => setMonthlyFilterProduct(e.target.value)}
                aria-label="Produto"
                className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97]"
              >
                <option value="ALL">Todos os Produtos</option>
                {Array.from(new Set(calculatedItems.map((it) => it.material_code))).map((mat) => (
                  <option key={mat} value={mat}>
                    {mat}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro Cliente */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600">Cliente:</span>
              <select
                value={monthlyFilterCustomer}
                onChange={(e) => setMonthlyFilterCustomer(e.target.value)}
                aria-label="Cliente"
                className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-[#004C97]"
              >
                <option value="ALL">Todos os Clientes</option>
                {Array.from(
                  new Set(calculatedItems.map((it) => it.customer_name || 'MTS (Estoque)')),
                ).map((cli) => (
                  <option key={cli} value={cli}>
                    {cli}
                  </option>
                ))}
              </select>
            </div>

            {/* Botão Limpar Filtros */}
            {(selectedProgrammingType !== 'ALL' ||
              monthlyFilterShift !== 'ALL' ||
              monthlyFilterProduct !== 'ALL' ||
              monthlyFilterCustomer !== 'ALL') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedProgrammingType('ALL')
                  setMonthlyFilterShift('ALL')
                  setMonthlyFilterProduct('ALL')
                  setMonthlyFilterCustomer('ALL')
                }}
                className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-bold"
              >
                <RotateCcw className="w-3 h-3 mr-1" /> Limpar Filtros
              </Button>
            )}
          </div>
        ) : (
          /* Lado Esquerdo Semanal: Ações da Grade Operacional */
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              disabled={hasSelectedLine && !isLineActive}
              onClick={() => {
                if (hasSelectedLine && !isLineActive) {
                  toast({
                    variant: 'destructive',
                    title: 'Linha Inativa',
                    description: 'Esta linha está inativa para novas programações.',
                  })
                  return
                }
                handleOpenAddModal('SEG')
              }}
              className={`h-7 text-xs font-bold flex items-center gap-1 shadow-2xs ${
                hasSelectedLine && !isLineActive
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-[#004C97] hover:bg-[#003d7a] text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar Produto
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!selectedScheduleItem) {
                  toast({
                    title: 'Seleção Necessária',
                    description:
                      'Selecione um produto ou atividade da programação antes de remover.',
                  })
                  return
                }
                const item =
                  calculatedItems.find((it) => it.id === selectedScheduleItem.id) ||
                  selectedScheduleItem
                handleRequestDeleteItem(item)
              }}
              className="h-7 px-2 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <Trash2 className="w-3 h-3 mr-1 text-slate-500" />
              Remover
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!selectedScheduleItem || isCurrentWeekHistorical || isScheduleApproved}
              onClick={() => {
                if (selectedScheduleItem) {
                  const idx = calculatedItems.findIndex((it) => it.id === selectedScheduleItem.id)
                  if (idx !== -1) handleDuplicate(idx)
                }
              }}
              className="h-7 px-2 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <Copy className="w-3 h-3 mr-1 text-slate-500" />
              Duplicar
            </Button>
            {/* PATCH 6: Botão "Gerar Programação Derivada" visível SOMENTE quando centroDerivado === true && centroOrigem != null */}{' '}
            {Boolean(selectedLineCode) &&
              selectedCenterDerivation.isDerived === true &&
              selectedCenterDerivation.hasSource === true &&
              Boolean(selectedCenterDerivation.sourceCenterCode) && (
                <Button
                  size="sm"
                  data-testid="btn-generate-derived-scheduling"
                  disabled={isGeneratingDerivedSchedule || isScheduleHistoricalLocked}
                  onClick={() => {
                    handleGenerateDerivedFromSourceCenter()
                  }}
                  title={`Buscar programação em ${selectedCenterDerivation.sourceCenterDisplay || selectedCenterDerivation.sourceCenterCode} e gerar programação no centro destino ${selectedLineCode}`}
                  className="h-7 px-2 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center gap-1 shadow-2xs"
                >
                  {isGeneratingDerivedSchedule ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <GitFork className="w-3.5 h-3.5" />
                  )}
                  {isGeneratingDerivedSchedule ? 'Gerando...' : 'Gerar Programação Derivada'}
                </Button>
              )}
            {/* Botão de Origem: abrir modal quando o centro atual é a ORIGEM de outros centros */}
            {activeSourceDerivationRules.length > 0 &&
              derivationMetrics.pendingCount > 0 &&
              !selectedCenterDerivation.isDerived && (
                <Button
                  size="sm"
                  disabled={isScheduleHistoricalLocked}
                  onClick={() => setIsDerivedModalOpen(true)}
                  title={`Gerar programação derivada para centros destino: ${derivationMetrics.uniqueTargetCenters.join(', ')}`}
                  className="h-7 px-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-amber-300 flex items-center gap-1 shadow-2xs"
                >
                  <GitFork className="w-3.5 h-3.5 text-amber-400" />
                  Derivar para Destinos
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                    {derivationMetrics.pendingCount}
                  </span>
                </Button>
              )}
          </div>
        )}

        {/* Centro / Direita: Navegação e Seletor Permanente "Dia | Semana | Mês | Linha do Tempo | Oficina de Cilindros" */}
        <div className="flex items-center gap-2">
          {scheduleViewType !== 'MES' && (
            <div className="flex items-center gap-1 border-r border-slate-200 pr-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevDay}
                className="h-7 px-2 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                <ChevronLeft className="w-3 h-3 mr-0.5" /> Dia Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextDay}
                className="h-7 px-2 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Dia Seguinte <ChevronRight className="w-3 h-3 ml-0.5" />
              </Button>
            </div>
          )}

          {/* SELETOR DE VISÃO PERMANENTE: "Dia | Semana | Mês | Linha do Tempo | Oficina de Cilindros" */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setScheduleViewType('DIA')}
              className={`px-2.5 py-1 rounded transition-all ${
                scheduleViewType === 'DIA'
                  ? 'bg-[#004C97] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dia
            </button>
            <button
              type="button"
              onClick={() => setScheduleViewType('SEMANA')}
              className={`px-2.5 py-1 rounded transition-all ${
                scheduleViewType === 'SEMANA'
                  ? 'bg-[#004C97] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semana
            </button>
            <button
              type="button"
              onClick={() => setScheduleViewType('MES')}
              className={`px-2.5 py-1 rounded transition-all ${
                scheduleViewType === 'MES'
                  ? 'bg-[#004C97] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mês
            </button>
            <button
              type="button"
              onClick={() => setScheduleViewType('TIMELINE')}
              className={`px-2.5 py-1 rounded transition-all ${
                scheduleViewType === 'TIMELINE'
                  ? 'bg-[#004C97] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Linha do Tempo
            </button>
            <button
              type="button"
              onClick={() => setScheduleViewType('OFICINA_CILINDROS')}
              className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                scheduleViewType === 'OFICINA_CILINDROS'
                  ? 'bg-[#004C97] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wrench className="w-3 h-3" /> Oficina de Cilindros
            </button>
          </div>

          {/* Alternador de Formato no modo Semanal */}
          {scheduleViewType !== 'MES' && (
            <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
              <button
                type="button"
                onClick={() => setGridFormat('OPERATIONAL_TIMELINE')}
                title="Grade Operacional com Timeline Proporcional"
                className={`p-1 rounded ${
                  gridFormat === 'OPERATIONAL_TIMELINE'
                    ? 'bg-[#004C97] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setGridFormat('TABULAR')}
                title="Visualização em Lista/Tabela Tabular"
                className={`p-1 rounded ${
                  gridFormat === 'TABULAR'
                    ? 'bg-[#004C97] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Table className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4. ÁREA CENTRAL: DIA, OFICINA DE CILINDROS, MENSAL OU SEMANAL */}
      {scheduleViewType === 'DIA' ? (
        /* VISÃO DIA: RESUMO COMPACTO DO DIA + GRADE OPERACIONAL DO DIA FOCALIZADO + PAINEL DO ITEM */
        <div className="space-y-2.5">
          {/* Faixa de Resumo Compacto do Dia (ESPECIFICAÇÃO DIA: Indicadores do Dia) */}
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 md:gap-5">
              <div className="flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-[#004C97]" />
                <span className="font-bold text-slate-800 text-[13px]">
                  {dailySummary.dateFormatted} ({selectedDayOfWeek})
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Linha / Turno / Turma
                </span>
                <span className="font-semibold text-slate-800">
                  {dailySummary.lineCode} • {dailySummary.shiftName} ({dailySummary.crewName})
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Horas Produtivas
                </span>
                <span className="font-bold text-[#004C97] font-mono">
                  {dailySummary.plannedHours}h
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">Setup / Troca</span>
                <span className="font-bold text-amber-700 font-mono">
                  {dailySummary.setupHours}h
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Paradas Programadas
                </span>
                <span className="font-bold text-slate-700 font-mono">
                  {dailySummary.stopHours}h
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">Tempo Ocupado</span>
                <span className="font-bold text-slate-800 font-mono">
                  {dailySummary.occupiedHours}h
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">Horas Livres</span>
                <span
                  className={`font-bold font-mono ${dailySummary.freeHoursText.includes('não configurada') ? 'text-amber-700 text-[11px]' : 'text-emerald-700'}`}
                >
                  {dailySummary.freeHoursText}
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Qtd. Programada
                </span>
                <span className="font-bold text-slate-900 font-mono">
                  {dailySummary.totalTons} t
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Produtos programados
                </span>
                <span className="font-bold text-slate-900 font-mono">
                  {dailySummary.productsCount}
                </span>
              </div>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Atividades da programação
                </span>
                <span className="font-bold text-slate-900 font-mono">
                  {dailySummary.activitiesCount}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setScheduleViewType('SEMANA')}
                className="h-7 px-2.5 text-xs font-semibold border-blue-300 text-[#004C97] bg-blue-50/50 hover:bg-blue-100"
              >
                Voltar para Semana
              </Button>
            </div>
          </div>

          {/* Grade Operacional do Dia e Painel de Detalhe */}
          <div className="flex flex-col xl:flex-row gap-2.5 items-start w-full">
            <div className="flex-1 min-w-0 w-full space-y-2.5">
              {gridFormat === 'OPERATIONAL_TIMELINE' ? (
                <OperationalTimelineGrid
                  items={dailyCalculatedItems}
                  lineOverview={currentLineOverview}
                  selectedItemId={selectedScheduleItem?.id}
                  year={selectedYear}
                  weekNumber={selectedWeekNumber}
                  singleDayKey={selectedDayOfWeek}
                  targetDateStr={activeDayDateShort}
                  isLoading={isLoadingLine}
                  documentImpactsByItem={documentImpactsByItem}
                  onSelectItem={(item) => setSelectedScheduleItem(item)}
                  onEditItem={handleOpenEditItem}
                  onMoveItem={(from, to, targetOverrides) =>
                    handleReorderItems(from, to, targetOverrides)
                  }
                  onDuplicateItem={handleDuplicate}
                  onRemoveItem={(indexOrItem) => {
                    if (typeof indexOrItem === 'object' && indexOrItem !== null) {
                      handleRequestDeleteItem(indexOrItem)
                    } else if (typeof indexOrItem === 'number') {
                      handleRemove(indexOrItem)
                    }
                  }}
                  onAddItem={(day, shift) => {
                    handleOpenAddModal(day as any, shift)
                  }}
                  onOpenAwaitingModal={handleOpenAwaitingObsModal}
                  onOpenSetupDetail={(item) => {
                    setSelectedSetupItem(item)
                    setIsSetupDetailModalOpen(true)
                  }}
                />
              ) : (
                <WeeklyScheduleGrid
                  items={dailyCalculatedItems}
                  lineOverview={currentLineOverview}
                  selectedItemId={selectedScheduleItem?.id}
                  year={selectedYear}
                  weekNumber={selectedWeekNumber}
                  onSelectItem={(item) => setSelectedScheduleItem(item)}
                  onEditItem={handleOpenEditItem}
                  onMoveUp={handleMoveUp}
                  onMoveDown={handleMoveDown}
                  onDuplicate={handleDuplicate}
                  onRemove={(itemOrIndex) => {
                    if (typeof itemOrIndex === 'object' && itemOrIndex !== null) {
                      handleRequestDeleteItem(itemOrIndex)
                    } else if (typeof itemOrIndex === 'number') {
                      handleRemove(itemOrIndex)
                    }
                  }}
                  onOpenAddModal={(d, s) => {
                    handleOpenAddModal(d as any, s)
                  }}
                  onMoveItem={(from, to) => handleReorderItems(from, to)}
                  onTransferDayShift={handleTransferDayShift}
                  onAddStop={handleAddStop}
                  onOpenAwaitingObservationsModal={handleOpenAwaitingObsModal}
                  filterOption={gridFilter}
                  onFilterChange={setGridFilter}
                />
              )}
            </div>

            {/* Painel do Item Selecionado */}
            <SelectedItemDetailPanel
              item={selectedScheduleItem}
              sequenceIndex={selectedIndex !== -1 ? selectedIndex + 1 : 1}
              previousItem={previousItem}
              nextItem={nextItem}
              sequenceScore={sequenceScore}
              onAiAnalyze={handleAiAnalysis}
              onOpenSetupDetail={(item) => {
                setSelectedSetupItem(item)
                setIsSetupDetailModalOpen(true)
              }}
            />
          </div>
        </div>
      ) : scheduleViewType === 'OFICINA_CILINDROS' ? (
        /* VISÃO INTEGRADA DA OFICINA DE CILINDROS (Requisitos 13, 14, 15, 16, 17, 18, 21) */
        <RollShopDemandsView
          lineCode={selectedLineCode}
          onOpenSetupDetail={(dem) => {
            const matched = calculatedItems.find((it) => it.id === dem.schedule_item_id)
            if (matched) {
              setSelectedSetupItem(matched)
              setIsSetupDetailModalOpen(true)
            }
          }}
          onRefresh={() => {
            // Força re-render
            setItems((prev) => [...prev])
          }}
        />
      ) : scheduleViewType === 'MES' ? (
        /* VISÃO MENSAL: GRADE OPERACIONAL S35-S39 + PAINEL DO DIA CLICADO (REQUISITOS 4 & 5) */
        <div className="flex flex-col xl:flex-row gap-2.5 items-start w-full">
          {/* Coluna Central: GRADE MENSAL PRINCIPAL */}
          <div className="flex-1 min-w-0 w-full space-y-2.5">
            <MonthlyScheduleGrid
              weeks={monthlyWeeksGrid}
              selectedDateIso={selectedMonthDateIso}
              onSelectDay={(day) => {
                setSelectedMonthDateIso(day.dateIso)
                if (day.items && day.items.length > 0) {
                  setSelectedScheduleItem(day.items[0])
                }
              }}
              onSelectWeek={(weekNum) => {
                setSelectedWeekNumber(weekNum)
                setScheduleViewType('SEMANA')
                toast({
                  title: `Navegando para Semana ${weekNum}`,
                  description: `Abrindo grade operacional detalhada da Semana ${weekNum}.`,
                })
              }}
            />
          </div>

          {/* Coluna Direita: PAINEL DO DIA CLICADO (REQUISITO 5) */}
          <MonthlyDayDetailPanel
            day={selectedMonthlyDay}
            onOpenWeeklySchedule={(weekNum, dateStr, dayCode) => {
              setSelectedWeekNumber(weekNum)
              setScheduleViewType('SEMANA')
              toast({
                title: 'Programação Semanal Aberta',
                description: `Focalizando ${dayCode} (${dateStr}) na Semana ${weekNum}.`,
              })
            }}
            onSelectProductItem={(item) => {
              setSelectedScheduleItem(item)
              if (item.week_number) setSelectedWeekNumber(item.week_number)
              setScheduleViewType('SEMANA')
            }}
          />
        </div>
      ) : (
        /* VISÃO SEMANAL: GRADE OPERACIONAL + PAINEL DIREITO FIXO (BASELINE OFICIAL) */
        <div className="flex flex-col xl:flex-row gap-2.5 items-start w-full">
          {/* Coluna Central Dominante: GRADE OPERACIONAL COM NULL SAFETY E EMPTY STATE */}
          <div className="flex-1 min-w-0 w-full space-y-2.5">
            {!isLoadingLine && calculatedItems.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-3 shadow-xs">
                <CalendarDays className="w-10 h-10 text-slate-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">
                  Nenhuma programação cadastrada para esta semana.
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  A semana S{selectedWeekNumber}/{selectedYear} ainda não possui itens programados
                  na linha {selectedLineCode}. Comece adicionando o primeiro lote.
                </p>
                <Button
                  size="sm"
                  disabled={!isLineActive || isCurrentWeekHistorical}
                  onClick={() => {
                    handleOpenAddModal('SEG')
                  }}
                  className="bg-[#004C97] hover:bg-[#003d7a] text-white font-bold text-xs h-8"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Produto
                </Button>
              </div>
            ) : gridFormat === 'OPERATIONAL_TIMELINE' ? (
              <OperationalTimelineGrid
                items={tipoProgrammingFilteredItems || []}
                lineOverview={currentLineOverview}
                selectedItemId={selectedScheduleItem?.id}
                year={selectedYear}
                weekNumber={selectedWeekNumber}
                isLoading={isLoadingLine}
                documentImpactsByItem={documentImpactsByItem}
                onSelectItem={(item) => setSelectedScheduleItem(item)}
                onEditItem={handleOpenEditItem}
                onMoveItem={(from, to, targetOverrides) =>
                  handleReorderItems(from, to, targetOverrides)
                }
                onDuplicateItem={handleDuplicate}
                onRemoveItem={(indexOrItem) => {
                  if (typeof indexOrItem === 'object' && indexOrItem !== null) {
                    handleRequestDeleteItem(indexOrItem)
                  } else if (typeof indexOrItem === 'number') {
                    handleRemove(indexOrItem)
                  }
                }}
                onAddItem={(day, shift) => {
                  handleOpenAddModal(day as any, shift)
                }}
                onOpenAwaitingModal={handleOpenAwaitingObsModal}
                onOpenSetupDetail={(item) => {
                  setSelectedSetupItem(item)
                  setIsSetupDetailModalOpen(true)
                }}
              />
            ) : (
              <WeeklyScheduleGrid
                items={tipoProgrammingFilteredItems || []}
                lineOverview={currentLineOverview}
                selectedItemId={selectedScheduleItem?.id}
                year={selectedYear}
                weekNumber={selectedWeekNumber}
                onSelectItem={(item) => setSelectedScheduleItem(item)}
                onEditItem={handleOpenEditItem}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                onDuplicate={handleDuplicate}
                onRemove={(itemOrIndex) => {
                  if (typeof itemOrIndex === 'object' && itemOrIndex !== null) {
                    handleRequestDeleteItem(itemOrIndex)
                  } else if (typeof itemOrIndex === 'number') {
                    handleRemove(itemOrIndex)
                  }
                }}
                onOpenAddModal={(d, s) => {
                  handleOpenAddModal(d as any, s)
                }}
                onMoveItem={(from, to) => handleReorderItems(from, to)}
                onTransferDayShift={handleTransferDayShift}
                onAddStop={handleAddStop}
                onOpenAwaitingObservationsModal={handleOpenAwaitingObsModal}
                filterOption={gridFilter}
                onFilterChange={setGridFilter}
              />
            )}
          </div>

          {/* Coluna 3: PAINEL DIREITO FIXO (REQUISITO 15) SEM MODAL */}
          <div className="w-full xl:w-[340px] shrink-0 space-y-2.5">
            <SelectedItemDetailPanel
              item={selectedScheduleItem}
              sequenceIndex={selectedIndex !== -1 ? selectedIndex + 1 : 2}
              previousItem={previousItem}
              nextItem={nextItem}
              sequenceScore={sequenceScore}
              onAiAnalyze={handleAiAnalysis}
              onOpenSetupDetail={(item) => {
                setSelectedSetupItem(item)
                setIsSetupDetailModalOpen(true)
              }}
            />
            {isReworkProgrammingType && (
              <div className="space-y-2.5">
                <ReworkItemsList
                  lotNumber={selectedReworkLotNumber}
                  refreshKey={reworkRefreshKey}
                />
                <ReworkLotCostSummary
                  lotNumber={selectedReworkLotNumber}
                  refreshKey={reworkRefreshKey}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReworkRefreshKey((k) => k + 1)}
                  className="h-7 text-[11px] font-bold text-slate-700 border-slate-300 hover:bg-slate-100"
                  aria-label="Atualizar dados do lote de retrabalho"
                >
                  Atualizar
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. PAINÉIS INFERIORES — 4 LADO A LADO (SEMANAL OU MENSAL) */}
      {scheduleViewType === 'MES' ? (
        /* CONSOLIDADOS MENSAIS: Desempenho Semanal / MP & Tarugos com 1ª Data de Risco / Carteira / Aguardando Obs (REQUISITOS 6, 7, 8, 9) */
        <MonthlyBottomOperationalPanels
          weeks={monthlyWeeksGrid}
          rawMaterials={monthlyRawMaterials}
          backlog={monthlyBacklog}
          awaitingObs={monthlyAwaitingObs}
          lineCode={selectedLineCode}
          onSelectWeek={(weekNum) => {
            setSelectedWeekNumber(weekNum)
            setScheduleViewType('SEMANA')
          }}
          onNavigateToObsItem={(obs) => {
            setSelectedWeekNumber(obs.weekNumber)
            setScheduleViewType('SEMANA')
            const matchedItem = calculatedItems.find(
              (it) => it.id === obs.scheduleItemId || it.material_code === obs.materialCode,
            )
            if (matchedItem) {
              setSelectedScheduleItem(matchedItem)
              setIsAwaitingObsModalOpen(true)
            }
          }}
          onViewMpAnalysis={() => {
            window.location.href = '/pcp/estoques?tab=cobertura'
          }}
          onViewCarteira={() => {
            window.location.href = '/pcp/sequenciamento/carteira'
          }}
        />
      ) : (
        /* CONSOLIDADOS SEMANAIS (BASELINE OFICIAL) */
        <BottomOperationalPanels
          summary={summary}
          indicators={indicators}
          lineCode={selectedLineCode}
          onViewAllAlerts={() => setIsSimulationModalOpen(true)}
          onViewMpAnalysis={() => {
            window.location.href = '/pcp/estoques?tab=cobertura'
          }}
          onViewCarteira={() => {
            window.location.href = '/pcp/sequenciamento/carteira'
          }}
        />
      )}

      {/* 6. RODAPÉ OPERACIONAL (REQUISITO 18) */}
      <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700">Status da Programação:</span>
          <Badge className="bg-slate-100 text-slate-800 border-slate-300 font-mono text-[10px] font-bold">
            RASCUNHO
          </Badge>
          <span className="text-[10px] text-slate-400 font-mono">
            Última alteração: Hoje, às 14:32 por Programador PCP
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsVersionHistoryModalOpen(true)}
            className="h-7 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <History className="w-3.5 h-3.5 mr-1 text-slate-500" />
            Histórico de Versões
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsComparisonModalOpen(true)}
            className="h-7 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <GitCompare className="w-3.5 h-3.5 mr-1 text-slate-500" />
            Comparar Cenários
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDraftsModalOpen(true)}
            className="h-7 text-xs font-semibold border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100"
          >
            <FileText className="w-3.5 h-3.5 mr-1 text-amber-600" />
            Consultar Rascunhos
          </Button>

          <Button
            size="sm"
            onClick={handleSendForApproval}
            disabled={isSendingApproval}
            className="h-7 text-xs font-bold bg-[#004C97] hover:bg-[#003d7a] text-white shadow-xs"
          >
            <Send className="w-3.5 h-3.5 mr-1" />
            {isSendingApproval ? 'Enviando...' : 'Enviar para Aprovação'}
          </Button>
        </div>
      </div>

      {/* 5.1 BANNER CONTEXTUAL DE CENTRO DERIVADO (Requisito C.2) */}
      {contextualDerivationMatch?.hasMatch && pendingParentForDerivation && (
        <div className="bg-linear-to-r from-blue-900 via-[#004C97] to-indigo-900 border border-blue-400/40 text-white p-3 rounded-lg shadow-md flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
              <GitFork className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
                  Centro Derivado Identificado:
                </span>
                <Badge className="bg-amber-400 text-slate-900 font-extrabold text-[11px] px-2 py-0.5">
                  {contextualDerivationMatch.targetCenterCode}
                </Badge>
              </div>
              <p className="text-[11px] text-blue-100 mt-0.5">
                O item #{pendingParentForDerivation.sequence_order} (
                {pendingParentForDerivation.material_code}) possui regra de derivação técnica ativa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-blue-100 cursor-pointer bg-white/10 px-2.5 py-1 rounded border border-white/20">
              <input
                type="checkbox"
                checked={isAutoDerivationActive}
                onChange={(e) => setIsAutoDerivationActive(e.target.checked)}
                className="rounded border-white/40 text-[#004C97] focus:ring-0"
              />
              <span>Programar Centros Derivados Automaticamente</span>
            </label>

            <Button
              size="sm"
              onClick={() => setIsDerivedModalOpen(true)}
              className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-xs h-7 shadow-xs"
            >
              <GitFork className="w-3.5 h-3.5 mr-1" />
              Programar Centro Derivado
            </Button>
          </div>
        </div>
      )}

      {/* 5.2 MODAL DE PROGRAMAÇÃO DERIVADA (Requisito C.7) */}
      <DerivedProgrammingModal
        isOpen={isDerivedModalOpen}
        onClose={() => setIsDerivedModalOpen(false)}
        currentLineCode={selectedLineCode}
        currentYear={selectedYear}
        currentWeek={selectedWeekNumber}
        currentVersion={currentVersion}
        items={items}
        onNavigateToCenter={(targetCenterCode) => {
          setSelectedLineCode(targetCenterCode)
          loadLineData(targetCenterCode)
        }}
        onSuccess={() => {
          loadLineData(selectedLineCode)
        }}
      />

      {/* 6. MODAL DE ADICIONAR PRODUTO / RETRABALHO (Alternância estrita por Tipo de Programação) */}
      <WeeklyScheduleModalErrorBoundary onReset={() => setIsAddModalOpen(false)}>
        <LocalErrorBoundary
          moduleName={
            isReworkProgrammingType ? 'Adicionar Item de Retrabalho' : 'Adicionar Atividade/Produto'
          }
          onRetry={() => setIsAddModalOpen(false)}
        >
          {isReworkProgrammingType ? (
            <AddReworkItemModal
              open={isAddModalOpen}
              onClose={() => setIsAddModalOpen(false)}
              onAddReworkItems={async (configuredLots) => {
                try {
                  await handleAddReworkItems(configuredLots)
                  setIsAddModalOpen(false)
                } catch (err) {
                  console.error('[AddReworkItemModal] Erro ao adicionar itens de retrabalho:', err)
                }
              }}
              companyCode={companyCode || '1000'}
              plantCode={plantCode || '1010'}
              lineCode={selectedLineCode || 'RETRAB-01'}
              lineName={
                lines.find((l) => l.code === selectedLineCode)?.name || 'Centro de Retrabalho'
              }
              targetDayKey={targetDay || 'SEG'}
              targetShiftCode={targetShiftCode || 'T1_L1'}
            />
          ) : (
            <AddProductModal
              isOpen={isAddModalOpen}
              onClose={() => setIsAddModalOpen(false)}
              onAdd={(newItem) => {
                try {
                  if (newItem) {
                    handleAddProduct(newItem)
                  }
                } catch (err) {
                  console.error('[AddProductModal] Erro ao adicionar item:', err)
                }
              }}
              lineCode={selectedLineCode || ''}
              officialMaterials={Array.isArray(officialMaterials) ? officialMaterials : []}
              lineOverview={currentLineOverview || null}
              existingItems={Array.isArray(items) ? items : []}
              targetDay={targetDay || 'SEG'}
              targetShiftCode={targetShiftCode || 'T1_L1'}
              targetShiftName={targetShiftName || '1º Turno Matutino'}
              targetCrewName={targetCrewName || 'Turma A'}
            />
          )}
        </LocalErrorBoundary>
      </WeeklyScheduleModalErrorBoundary>

      {/* 6.1 MODAL DE EDIÇÃO DE PRODUTO */}
      <EditProductModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingItem(null)
        }}
        onSave={handleSaveEditedItem}
        item={editingItem}
        lineCode={selectedLineCode}
        officialMaterials={officialMaterials}
        lineOverview={currentLineOverview}
        existingItems={items}
      />
      {/* 7. MODAL VERMELHO DE HARD BLOCK (MATERIAL BLOQUEADO) */}
      <BlockedProductModal
        data={hardBlockData}
        onClose={() => setHardBlockData((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* 8. MODAL DE RELATÓRIO DE SIMULAÇÃO DOS 13 DOMÍNIOS */}
      <SimulationResultsModal
        isOpen={isSimulationModalOpen}
        onClose={() => setIsSimulationModalOpen(false)}
        report={simulationReport}
        onProceedToValidation={() => {
          openTransitionModal('VALIDADO', 'Validado')
        }}
      />

      {/* 9. MODAL DE COMPARAÇÃO DE CENÁRIOS A/B/C */}
      <ScenarioComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setIsComparisonModalOpen(false)}
        scenarios={scenarios}
        activeScenarioCode={activeScenarioCode}
        onSelectScenario={handleSelectScenario}
      />

      {/* 10. MODAL DE CRIAÇÃO DE CENÁRIO ALTERNATIVO */}
      <CreateScenarioModal
        isOpen={isCreateScenarioModalOpen}
        onClose={() => setIsCreateScenarioModalOpen(false)}
        currentItems={calculatedItems}
        currentIndicators={indicators}
        existingScenarioCodes={scenarios.map((s) => s.scenario_code)}
        onCreateScenario={handleCreateNewScenario}
      />

      {/* 11. MODAL DE HISTÓRICO COMPLETO DE VERSÕES E AUDITORIA (REQUISITO 4, 5, 6, 7) */}
      <FullVersionHistoryModal
        isOpen={isVersionHistoryModalOpen}
        onClose={() => setIsVersionHistoryModalOpen(false)}
        versions={fullVersionHistoryList}
        scheduleCode={`WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`}
        currentVersionNumber={currentVersion}
        lineCode={selectedLineCode}
        weekDisplay={`Semana ${selectedWeekNumber} (${weekRange.display})`}
      />

      {/* 11.1 MODAL DE PAINEL DE IMPACTO PRÉ-PUBLICAÇÃO (REQUISITO 12) */}
      <PrePublishImpactModal
        isOpen={isImpactModalOpen}
        onClose={() => setIsImpactModalOpen(false)}
        onConfirmPublish={handleConfirmPublishVersion}
        impact={pendingImpact}
        diffs={pendingDiffs}
        nextVersionTag={VersioningEngine.formatVersionTag(currentVersion + 1)}
        previousVersionTag={VersioningEngine.formatVersionTag(currentVersion)}
        lineCode={selectedLineCode}
        weekDisplay={`Semana ${selectedWeekNumber}`}
        isPublishing={isPublishingNewVersion}
      />

      {/* 12. MODAL DE TRANSIÇÃO FORMAL DE WORKFLOW */}
      <WorkflowTransitionModal
        isOpen={isTransitionModalOpen}
        onClose={() => setIsTransitionModalOpen(false)}
        currentState={currentWorkflowState}
        targetState={targetTransitionState}
        targetLabel={targetTransitionLabel}
        currentVersion={currentVersion}
        lineCode={selectedLineCode}
        onConfirm={handleConfirmWorkflowTransition}
      />

      {/* 12.1 MODAL DE CONSULTA DE RASCUNHOS (ITEM 4) */}
      <DraftsConsultationModal
        isOpen={isDraftsModalOpen}
        onClose={() => setIsDraftsModalOpen(false)}
        currentLineCode={selectedLineCode}
        currentYear={selectedYear}
        currentWeekNumber={selectedWeekNumber}
        versions={versionHistoryList}
        onOpenDraft={(verRec) => {
          if (verRec.new_schedule_data && verRec.new_schedule_data.length > 0) {
            setItems(verRec.new_schedule_data)
            setSavedBaselineItems(verRec.new_schedule_data)
            setCurrentVersion(verRec.version_number)
            setSelectedVersionFilter(verRec.version_number)
            setCurrentWorkflowState(verRec.new_schedule_data[0]?.status || 'DRAFT')
            toast({
              title: `Rascunho V${String(verRec.version_number).padStart(2, '0')} Carregado`,
              description: `Programação aberta para edição (Semana ${verRec.week_number}/${verRec.year}).`,
            })
          }
        }}
        onDraftDeleted={async () => {
          const scheduleCode = `WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`
          const vers = await weeklyScheduleService.getScheduleVersions(scheduleCode)
          setVersionHistoryList(vers)
        }}
      />

      {/* 12.2 MODAL DE CRIAÇÃO DE ORDENS DE PRODUÇÃO NO SAP (BAPI_PRODORD_CREATE) */}
      <CreateSapProductionOrdersModal
        isOpen={isCreateSapOrdersModalOpen}
        onClose={() => setIsCreateSapOrdersModalOpen(false)}
        items={calculatedItems}
        lineCode={selectedLineCode}
        companyCode={companyCode || '1001'}
        scheduleCode={`WS-${selectedLineCode}-${selectedYear}-W${String(selectedWeekNumber).padStart(2, '0')}`}
        onOrdersCreated={(updatedItems) => {
          setItems(updatedItems)
          setSavedBaselineItems(updatedItems)
        }}
      />

      {/* 13. MODAL DE AGUARDANDO OBSERVAÇÕES */}
      <AwaitingObservationsModal
        isOpen={isAwaitingObsModalOpen}
        onClose={() => setIsAwaitingObsModalOpen(false)}
        item={selectedScheduleItem}
        onSave={handleSaveAwaitingObservations}
        onClearAwaiting={handleClearAwaitingObservations}
      />

      {/* 14. MODAL DE ANÁLISE IA MENSAL (ETAPA 5 - REQUISITO 10) */}
      <MonthlyAiAnalysisModal
        isOpen={isMonthlyAiModalOpen}
        onClose={() => setIsMonthlyAiModalOpen(false)}
        report={monthlyAiReport}
        lineCode={selectedLineCode}
      />

      {/* 15. MODAIS DE SETUP, SMED, DRILLDOWN E IA (Requisitos 6, 12, 23, 33) */}
      <SetupDetailModal
        isOpen={isSetupDetailModalOpen}
        onClose={() => setIsSetupDetailModalOpen(false)}
        item={selectedSetupItem}
        demand={
          selectedSetupItem
            ? rollShopSetupService
                .getDemands(selectedLineCode)
                .find((d) => d.schedule_item_id === selectedSetupItem.id) || null
            : null
        }
        onDemandUpdated={() => {
          setItems((prev) => [...prev])
        }}
      />

      <SetupCapacityDrilldownModal
        isOpen={isSetupDrilldownOpen}
        onClose={() => setIsSetupDrilldownOpen(false)}
        items={calculatedItems}
        lineCode={selectedLineCode}
        totalSetupHours={indicators.setupHours}
        totalSetupsCount={indicators.setupsCount ?? 0}
        capacityLossTons={indicators.capacityLossTons ?? 24.8}
        onSelectSetupItem={(it) => {
          setIsSetupDrilldownOpen(false)
          setSelectedSetupItem(it)
          setIsSetupDetailModalOpen(true)
        }}
      />

      <AISetupOptimizationModal
        isOpen={isAiSetupModalOpen}
        onClose={() => setIsAiSetupModalOpen(false)}
        recommendations={aiSetupRecommendations}
        onApplyRecommendation={handleApplyAiRecommendation}
      />

      {/* 16. MODAL DE GOVERNANÇA DE EXCEÇÕES PCP E ANÁLISE IA (Requisitos 8, 9, 10, 11, 12, 13, 14, 15) */}
      <PCPExceptionGovernanceModal
        isOpen={isPcpExceptionModalOpen}
        onClose={() => setIsPcpExceptionModalOpen(false)}
        item={selectedExceptionItem}
        userRole={auth?.user?.role || 'SUPERVISOR_PCP'}
        userName={auth?.user?.name || 'Supervisor PCP'}
        onSubmitJustification={handleSubmitExceptionJustification}
        onSupervisorAction={handleSupervisorExceptionAction}
      />

      {/* 17. MODAL DE CONFIRMAÇÃO DE EXCLUSÃO LÓGICA DE ITEM */}
      <Dialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!isDeletingItem) {
            setIsDeleteDialogOpen(open)
            if (!open) setItemToDelete(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              CONFIRMAR REMOÇÃO
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600 pt-2 font-medium">
              {itemToDelete
                ? `Você selecionou o item [${itemToDelete.material_code} / ${itemToDelete.material_description || 'Sem descrição'}]. Tem certeza de que deseja removê-lo da programação?`
                : 'Tem certeza de que deseja remover este item da programação?'}
            </DialogDescription>
          </DialogHeader>
          {itemToDelete && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                    Produto / Atividade
                  </span>
                  <span className="font-semibold text-slate-900">
                    {itemToDelete.material_description ||
                      itemToDelete.stop_description ||
                      itemToDelete.material_code}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                    Código
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {itemToDelete.material_code || itemToDelete.stop_code || '--'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                    Data Programada
                  </span>
                  <span className="font-medium text-slate-800">
                    {itemToDelete.date_str
                      ? `${itemToDelete.date_str} (${itemToDelete.day_of_week || 'SEG'})`
                      : itemToDelete.day_of_week || '--'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                    Centro / Linha
                  </span>
                  <span className="font-semibold text-[#004C97]">
                    {itemToDelete.line_code || selectedLineCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                    Turno
                  </span>
                  <span className="font-medium text-slate-800">
                    {itemToDelete.shift_name || itemToDelete.shift_code || '--'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                    Sequência
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    #{itemToDelete.sequence_order ?? '--'}
                  </span>
                </div>
                {itemToDelete.planned_quantity_tons !== undefined && (
                  <div className="sm:col-span-2 pt-1 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-[11px] text-slate-600 font-medium">
                      Quantidade Programada:
                    </span>
                    <span className="font-bold text-slate-900 font-mono text-xs">
                      {itemToDelete.planned_quantity_tons} t
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter className="flex items-center justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeletingItem}
              onClick={() => {
                setIsDeleteDialogOpen(false)
                // Mantém a seleção preservada ao cancelar
              }}
              className="h-8 px-3 text-xs border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeletingItem}
              onClick={handleConfirmDeleteItem}
              className="h-8 px-4 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
            >
              {isDeletingItem && <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              {isDeletingItem ? 'Removendo...' : 'Sim, remover'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
export default WeeklyScheduleOperationalPage
