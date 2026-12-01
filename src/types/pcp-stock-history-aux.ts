/**
 * Tipos auxiliares para o módulo Histórico Estoque (PCP Robotizado).
 *
 * Motivo do arquivo: `Awaited<ReturnType<typeof generateStockHistoryAiAnalysis>>`
 * (decisão registrada em projeto) não pode ser usado quando o tipo derivado é
 * importado por uma tela sem arrastar o runtime da service; aqui fica a versão
 * estrutural equivalente, sem duplicar a fonte da verdade da service.
 */

/** Resultado do endpoint /backend/v1/pcp/stock-history/ai-analysis. */
export interface StockHistoryAiAnalysisResult {
  success: boolean
  analise_markdown?: string
  gerado_em?: string
  gerado_por?: string
  error?: string
}
