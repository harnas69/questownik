import type { ChangeEvent, ReactNode } from 'react'
import type { ValidationError } from '../../lib/points'
import type { EditorPoints } from './useEditorPoints'

export interface EditorViewProps {
  ed: EditorPoints
  templateId: string | null
  errors: ValidationError[]
  selectedErrors: ValidationError[]
  saving: boolean
  saveLabel: string
  banner: ReactNode
  map: ReactNode
  onSave: () => void
  onExport: () => void
  onImport: (e: ChangeEvent<HTMLInputElement>) => void
  onGoToError: (e: ValidationError) => void
}