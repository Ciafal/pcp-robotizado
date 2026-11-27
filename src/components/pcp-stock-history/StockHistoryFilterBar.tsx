import React, { useState } from 'react'
import {
  StockHistoryFilterState,
  PeriodicidadeFiltro,
  CriterioConsolidacao,
} from '../../types/pcp-stock-history'
import { Card } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import {
  Filter,
  RotateCcw,
  RefreshCw,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Search,
  Calendar,
} from 'lucide-react'

interface StockHistoryFilterBarProps {
  filters: StockHistoryFilterState
  onChange: (filters: StockHistoryFilterState) => void
  onSearch: () => void
  onReset: () => void
  onTriggerSap: () => void
  onSaveQuery: () => void
  loadingSap?: boolean
}

export const StockHistoryFilterBar: React.FC<StockHistoryFilterBarProps> = ({
  filters,
  onChange,
  onSearch,
  onReset,
  onTriggerSap,
  onSaveQuery,
  loadingSap = false,
}) => {
  const [collapsed, setCollapsed] = useState(false)

  const updateField = <K extends keyof StockHistoryFilterState>(
    field: K,
    val: StockHistoryFilterState[K],
  ) => {
    onChange({ ...filters, [field]: val })
  }

  return (
    <Card className="p-4 mb-5 border-slate-200 shadow-sm bg-white">
      {/* Barra superior de ações e estado */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#004c97]" />
          <span className="font-semibold text-slate-800 text-sm">
            Filtros da Consulta Histórica
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-[#004c97] font-medium border border-blue-200">
            {filters.periodicidade} • Critério:{' '}
            {filters.criterio_consolidacao === 'FECHAMENTO'
              ? 'Saldo Fechamento'
              : 'Média de Saldos'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            className="text-xs h-8 text-slate-600 hover:text-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Limpar filtros
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onTriggerSap}
            disabled={loadingSap}
            className="text-xs h-8 border-blue-300 text-[#004c97] hover:bg-blue-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loadingSap ? 'animate-spin' : ''}`} />
            {loadingSap ? 'Sincronizando...' : 'Atualizar dados SAP'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onSaveQuery}
            className="text-xs h-8 border-slate-300 text-slate-700"
          >
            <BookmarkCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Salvar consulta
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={onSearch}
            className="text-xs h-8 bg-[#004c97] hover:bg-[#003870] text-white font-medium px-4 shadow-sm"
          >
            <Search className="w-3.5 h-3.5 mr-1.5" />
            Consultar
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="text-xs h-8 px-2 text-slate-500"
            aria-label={collapsed ? 'Expandir filtros' : 'Recolher filtros'}
          >
            {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Grade de controles de filtros (recolhível) */}
      {!collapsed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-3">
          {/* Empresa */}
          <div>
            <Label
              htmlFor="filtro-empresa"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Empresa
            </Label>
            <Select value={filters.empresa} onValueChange={(v) => updateField('empresa', v)}>
              <SelectTrigger id="filtro-empresa" className="h-8 text-xs bg-slate-50">
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todas as Empresas</SelectItem>
                <SelectItem value="CIAFAL">CIAFAL</SelectItem>
                <SelectItem value="ARCELOR">ARCELOR</SelectItem>
                <SelectItem value="VALLOUREC">VALLOUREC</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Centro SAP */}
          <div>
            <Label
              htmlFor="filtro-centro"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Centro SAP
            </Label>
            <Select value={filters.centro} onValueChange={(v) => updateField('centro', v)}>
              <SelectTrigger id="filtro-centro" className="h-8 text-xs bg-slate-50">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os Centros</SelectItem>
                <SelectItem value="3001">3001 - Matriz</SelectItem>
                <SelectItem value="3002">3002 - Filial SDC</SelectItem>
                <SelectItem value="3003">3003 - Filial L2</SelectItem>
                <SelectItem value="3004">3004 - Centro KS</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Linha de Produção */}
          <div>
            <Label
              htmlFor="filtro-linha"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Linha Produção
            </Label>
            <Select
              value={filters.linha_producao}
              onValueChange={(v) => updateField('linha_producao', v)}
            >
              <SelectTrigger id="filtro-linha" className="h-8 text-xs bg-slate-50">
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todas as Linhas</SelectItem>
                <SelectItem value="L1">L1 - Laminação 1</SelectItem>
                <SelectItem value="L2">L2 - Laminação 2</SelectItem>
                <SelectItem value="SDC">SDC - Sidercentro</SelectItem>
                <SelectItem value="LPP">LPP - Perfis Pesados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Grupo de Estoque */}
          <div>
            <Label
              htmlFor="filtro-grupo"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Grupo Estoque
            </Label>
            <Select
              value={filters.grupo_estoque}
              onValueChange={(v) => updateField('grupo_estoque', v)}
            >
              <SelectTrigger id="filtro-grupo" className="h-8 text-xs bg-slate-50">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os Grupos</SelectItem>
                <SelectItem value="CIAFAL">CIAFAL</SelectItem>
                <SelectItem value="CIAFAL / TERCEIROS">CIAFAL / TERCEIROS</SelectItem>
                <SelectItem value="ARCELOR">ARCELOR</SelectItem>
                <SelectItem value="VALLOUREC">VALLOUREC</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tipo de Material */}
          <div>
            <Label
              htmlFor="filtro-tipo-mat"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Tipo Material
            </Label>
            <Select
              value={filters.tipo_material}
              onValueChange={(v) => updateField('tipo_material', v)}
            >
              <SelectTrigger id="filtro-tipo-mat" className="h-8 text-xs bg-slate-50">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os Tipos</SelectItem>
                <SelectItem value="Matéria-prima">Matéria-prima</SelectItem>
                <SelectItem value="Semiacabado">Semiacabado</SelectItem>
                <SelectItem value="Acabado">Produto Acabado</SelectItem>
                <SelectItem value="Subproduto">Subproduto (Sucata/Carepa)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Situação do Estoque */}
          <div>
            <Label
              htmlFor="filtro-situacao"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Situação Estoque
            </Label>
            <Select
              value={filters.situacao_estoque}
              onValueChange={(v) => updateField('situacao_estoque', v)}
            >
              <SelectTrigger id="filtro-situacao" className="h-8 text-xs bg-slate-50">
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todas as Situações</SelectItem>
                <SelectItem value="utilizacao_livre">Utilização Livre</SelectItem>
                <SelectItem value="segmento_estoque">Segmento Estoque</SelectItem>
                <SelectItem value="transito_te">Trânsito e TE</SelectItem>
                <SelectItem value="controle_qualidade">Controle de Qualidade</SelectItem>
                <SelectItem value="restrito">Restrito</SelectItem>
                <SelectItem value="bloqueado">Bloqueado</SelectItem>
                <SelectItem value="devolucoes">Devoluções</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Periodicidade */}
          <div>
            <Label
              htmlFor="filtro-periodicidade"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Periodicidade
            </Label>
            <Select
              value={filters.periodicidade}
              onValueChange={(v) => updateField('periodicidade', v as PeriodicidadeFiltro)}
            >
              <SelectTrigger id="filtro-periodicidade" className="h-8 text-xs bg-slate-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DIARIA">Diária</SelectItem>
                <SelectItem value="SEMANAL">Semanal</SelectItem>
                <SelectItem value="MENSAL">Mensal</SelectItem>
                <SelectItem value="TRIMESTRAL">Trimestral</SelectItem>
                <SelectItem value="SEMESTRAL">Semestral</SelectItem>
                <SelectItem value="ANUAL">Anual</SelectItem>
                <SelectItem value="DATAS_PERSONALIZADAS">Datas Personalizadas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Critério de Consolidação */}
          <div>
            <Label
              htmlFor="filtro-criterio"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Critério Período
            </Label>
            <Select
              value={filters.criterio_consolidacao}
              onValueChange={(v) => updateField('criterio_consolidacao', v as CriterioConsolidacao)}
            >
              <SelectTrigger id="filtro-criterio" className="h-8 text-xs bg-slate-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="FECHAMENTO">Saldo de Fechamento</SelectItem>
                <SelectItem value="MEDIA">Média dos Saldos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Data Inicial */}
          <div>
            <Label
              htmlFor="filtro-data-ini"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Data Inicial
            </Label>
            <Input
              id="filtro-data-ini"
              type="date"
              value={filters.data_inicial}
              onChange={(e) => updateField('data_inicial', e.target.value)}
              className="h-8 text-xs bg-slate-50"
            />
          </div>

          {/* Data Final */}
          <div>
            <Label
              htmlFor="filtro-data-fim"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Data Final
            </Label>
            <Input
              id="filtro-data-fim"
              type="date"
              value={filters.data_final}
              onChange={(e) => updateField('data_final', e.target.value)}
              className="h-8 text-xs bg-slate-50"
            />
          </div>

          {/* Pesquisa por Material / Código */}
          <div className="lg:col-span-2">
            <Label
              htmlFor="filtro-termo"
              className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1 block"
            >
              Buscar Código SAP ou Descrição
            </Label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <Input
                id="filtro-termo"
                type="text"
                placeholder="Ex: CA-50, Billet, 1000234..."
                value={filters.termo_pesquisa || ''}
                onChange={(e) => updateField('termo_pesquisa', e.target.value)}
                className="h-8 pl-8 text-xs bg-slate-50"
              />
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
