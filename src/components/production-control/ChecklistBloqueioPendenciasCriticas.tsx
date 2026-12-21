import React from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  TOPIC_LABELS,
  type CriticalTopicId,
  type MotivoBloqueio,
} from '@/services/checklist-critical-pendencies-service'

interface Props {
  motivos: MotivoBloqueio[]
  onAbrirPainel: (topicId: CriticalTopicId) => void
}

/**
 * Box de bloqueio do fechamento por pendências críticas.
 * Complementa o bloco já existente "Fechamento Bloqueado" do header,
 * sem alterar nada do que já funciona: quando há condição impeditiva,
 * mostra os motivos (clicáveis, abrem o painel respectivo do bloco).
 */
export const ChecklistBloqueioPendenciasCriticas: React.FC<Props> = ({
  motivos,
  onAbrirPainel,
}) => {
  if (!motivos || motivos.length === 0) return null

  return (
    <Alert role="status" aria-live="polite" className="border-rose-300 bg-rose-50/80 text-rose-900">
      <Lock className="h-4 w-4 text-rose-600" aria-hidden="true" />
      <AlertTitle className="text-sm font-bold text-rose-900 flex items-center gap-2">
        Fechamento bloqueado por pendências críticas.
      </AlertTitle>
      <AlertDescription>
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <span className="text-xs text-rose-800">Motivos:</span>
          {motivos.map((m) => (
            <Button
              key={m.topicId}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onAbrirPainel(m.topicId)}
              className="h-7 text-xs font-medium border-rose-300 bg-white text-rose-800 hover:bg-rose-100 gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
              {m.quantidade}{' '}
              {m.quantidade === 1
                ? TOPIC_LABELS[m.topicId].replace('s', '')
                : TOPIC_LABELS[m.topicId]}
            </Button>
          ))}
        </div>
        <p className="text-[11px] text-rose-700 mt-1.5">
          Regularize as pendências acima (ou registre o tratamento) antes de confirmar o fechamento.
          Ao atualizar, a reavaliação é automática.
        </p>
      </AlertDescription>
    </Alert>
  )
}

export default ChecklistBloqueioPendenciasCriticas
