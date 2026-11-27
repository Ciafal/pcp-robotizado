import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import {
  FileText,
  FileSpreadsheet,
  Printer,
  Mail,
  Share2,
  Sparkles,
  CheckCircle,
  Loader2,
} from 'lucide-react'
import {
  MatrizLinhaHierarquia,
  StockHistoryKPIs,
  StockHistoryFilterState,
} from '../../types/pcp-stock-history'
import { formatTons3Decimals, formatTons3DecimalsValue } from '../../lib/formatters-ptbr'
import { pb } from '../../lib/pocketbase/client'
import { toast } from '../../hooks/use-toast'

interface StockExportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  matriz: { linhas: MatrizLinhaHierarquia[]; datas: string[] }
  kpis: StockHistoryKPIs
  filtros: StockHistoryFilterState
  onOpenAiAnalysis?: () => void
}

export const StockExportModal: React.FC<StockExportModalProps> = ({
  open,
  onOpenChange,
  matriz,
  kpis,
  filtros,
  onOpenAiAnalysis,
}) => {
  const [emailDestinatario, setEmailDestinatario] = useState('')
  const [mensagemEmail, setMensagemEmail] = useState('')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [shared, setShared] = useState(false)

  // 1. Exportação Excel (CSV pt-BR delimitado por ponto e vírgula)
  const handleExportExcel = () => {
    try {
      const headers = ['Grupo de Estoque', 'Tipo Material', 'Classificacao', ...matriz.datas]
      const rows = matriz.linhas.map((l) => {
        const rowVals = matriz.datas.map((d) => {
          const v = l.valores_por_data[d]?.somatorio || 0
          return formatTons3DecimalsValue(v)
        })
        return [
          `"${l.grupo_estoque.replace(/"/g, '""')}"`,
          `"${l.tipo_material.replace(/"/g, '""')}"`,
          `"${l.classificacao.replace(/"/g, '""')}"`,
          ...rowVals.map((rv) => `"${rv}"`),
        ].join(';')
      })

      const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `historico_estoque_ciafal_${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: 'Exportação Excel concluída',
        description: 'Planilha CSV exportada com separador e formatação brasileira.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro na exportação',
        description: err.message,
        variant: 'destructive',
      })
    }
  }

  // 2. Impressão / PDF do Relatório
  const handlePrintPdf = () => {
    window.print()
  }

  // 3. Enviar por E-mail (via Resend owner no backend do HUB)
  const handleSendEmail = async () => {
    if (!emailDestinatario || !emailDestinatario.includes('@')) {
      toast({
        title: 'E-mail inválido',
        description: 'Por favor informe um endereço de e-mail válido.',
        variant: 'destructive',
      })
      return
    }

    setSendingEmail(true)
    try {
      const res = await pb.send('/backend/v1/pcp/industrializer/send-email', {
        method: 'POST',
        body: {
          to: emailDestinatario,
          subject: `Relatório Histórico de Estoque - CIAFAL (${kpis.data_mais_recente || 'Atual'})`,
          html: `
            <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <h2 style="color: #004c97; margin-top: 0;">PCP Robotizado - Relatório Histórico de Estoque</h2>
              <p>Segue consolidado de estoque referente à posição <strong>${kpis.data_mais_recente}</strong>.</p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0;">
                <p style="margin: 4px 0;"><strong>Estoque Total:</strong> ${formatTons3Decimals(kpis.estoque_total)}</p>
                <p style="margin: 4px 0;"><strong>Ciafal:</strong> ${formatTons3Decimals(kpis.estoque_ciafal)}</p>
                <p style="margin: 4px 0;"><strong>Terceiros:</strong> ${formatTons3Decimals(kpis.estoque_terceiros)}</p>
                <p style="margin: 4px 0;"><strong>Arcelor:</strong> ${formatTons3Decimals(kpis.estoque_arcelor)}</p>
                <p style="margin: 4px 0;"><strong>Vallourec:</strong> ${formatTons3Decimals(kpis.estoque_vallourec)}</p>
              </div>
              ${mensagemEmail ? `<p><em>Nota do remetente:</em> ${mensagemEmail}</p>` : ''}
              <p style="font-size: 11px; color: #64748b; margin-top: 25px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                Gerado automaticamente pelo HUB Industrial Ciafal • PCP Robotizado
              </p>
            </div>
          `,
        },
      })

      toast({
        title: 'E-mail enviado com sucesso',
        description: `O consolidado foi transmitido para ${emailDestinatario}.`,
      })
      setEmailDestinatario('')
      setMensagemEmail('')
    } catch (err: any) {
      toast({
        title: 'Falha no envio de e-mail',
        description: err.message || 'Verifique o serviço de e-mail corporativo.',
        variant: 'destructive',
      })
    } finally {
      setSendingEmail(false)
    }
  }

  // 4. Compartilhar no HUB
  const handleShareHub = () => {
    navigator.clipboard.writeText(window.location.href)
    setShared(true)
    toast({
      title: 'Link copiado!',
      description: 'Link com o relatório compartilhado copiado para a área de transferência.',
    })
    setTimeout(() => setShared(false), 3000)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-full p-6 bg-white overflow-hidden">
        <DialogHeader className="pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-[#004c97]" />
            <DialogTitle className="text-lg font-bold text-slate-900">
              Exportação e Compartilhamento
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-600">
            Exporte os dados da consulta histórica conforme os filtros ativos nos padrões Ciafal.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
          {/* Botão Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-start gap-3 p-3 text-left border border-slate-200 rounded-lg hover:border-emerald-500 hover:bg-emerald-50/30 transition-all focus:outline-none"
          >
            <div className="p-2 rounded-md bg-emerald-100 text-emerald-700 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Exportar Excel (CSV)</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Download da matriz formatada em pt-BR com cabeçalhos e subtotais.
              </div>
            </div>
          </button>

          {/* Botão PDF / Imprimir */}
          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex items-start gap-3 p-3 text-left border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50/30 transition-all focus:outline-none"
          >
            <div className="p-2 rounded-md bg-blue-100 text-[#004c97] shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Gerar PDF / Imprimir</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Layout A4 oficial Ciafal com logotipo, filtros e Total Geral.
              </div>
            </div>
          </button>

          {/* Compartilhar Link HUB */}
          <button
            type="button"
            onClick={handleShareHub}
            className="flex items-start gap-3 p-3 text-left border border-slate-200 rounded-lg hover:border-indigo-500 hover:bg-indigo-50/30 transition-all focus:outline-none"
          >
            <div className="p-2 rounded-md bg-indigo-100 text-indigo-700 shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Compartilhar no HUB</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {shared
                  ? 'Link copiado com sucesso!'
                  : 'Copia link direto para este relatório com filtros.'}
              </div>
            </div>
          </button>

          {/* Gerar Resumo com IA */}
          <button
            type="button"
            onClick={() => {
              onOpenChange(false)
              if (onOpenAiAnalysis) onOpenAiAnalysis()
            }}
            className="flex items-start gap-3 p-3 text-left border border-slate-200 rounded-lg hover:border-purple-500 hover:bg-purple-50/30 transition-all focus:outline-none"
          >
            <div className="p-2 rounded-md bg-purple-100 text-purple-700 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Gerar Resumo com IA</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Abre o motor executivo de inteligência sobre o período consultado.
              </div>
            </div>
          </button>
        </div>

        {/* Seção Enviar por E-mail */}
        <div className="mt-2 p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Mail className="w-4 h-4 text-[#004c97]" />
            <span className="text-xs font-bold text-slate-800">Enviar por E-mail (Resend)</span>
          </div>

          <div className="space-y-2">
            <div>
              <Label htmlFor="destinatario-email" className="text-[11px] text-slate-600 block mb-1">
                E-mail do Destinatário
              </Label>
              <Input
                id="destinatario-email"
                type="email"
                placeholder="exemplo@ciafal.com.br"
                value={emailDestinatario}
                onChange={(e) => setEmailDestinatario(e.target.value)}
                className="h-8 text-xs bg-white"
              />
            </div>

            <div>
              <Label htmlFor="msg-email" className="text-[11px] text-slate-600 block mb-1">
                Observações adicionais (opcional)
              </Label>
              <Textarea
                id="msg-email"
                placeholder="Insira observações relevantes para a equipe..."
                value={mensagemEmail}
                onChange={(e) => setMensagemEmail(e.target.value)}
                rows={2}
                className="text-xs bg-white resize-none"
              />
            </div>

            <div className="flex justify-end pt-1">
              <Button
                variant="default"
                size="sm"
                onClick={handleSendEmail}
                disabled={sendingEmail}
                className="h-8 text-xs bg-[#004c97] hover:bg-[#003870] text-white"
              >
                {sendingEmail ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Mail className="w-3.5 h-3.5 mr-1.5" />
                    Disparar E-mail
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200 mt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs text-slate-700"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
