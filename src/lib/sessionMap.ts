import type { SessionRow } from './ranking'
import type { AnswerResult, SessionState } from '../types/game'

type Raw = Record<string, unknown>

const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string | null => (typeof v === 'string' ? v : null)
const count = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null
// null i tekst są poprawne, undefined (brak pola) nie
const nullableText = (v: unknown): string | null | undefined =>
  v === null ? null : typeof v === 'string' ? v : undefined

export function toSessionRow(raw: unknown): SessionRow | null {
  if (!isRaw(raw)) return null
  const id = text(raw.id)
  const team = text(raw.team_name)
  const idx = count(raw.current_idx)
  const score = count(raw.score)
  const correct = count(raw.correct_count)
  const started = text(raw.started_at)
  const finished = nullableText(raw.finished_at)
  if (
    id === null || team === null || idx === null || score === null ||
    correct === null || started === null || finished === undefined
  ) {
    return null
  }
  return {
    id,
    team_name: team,
    current_idx: idx,
    score,
    correct_count: correct,
    started_at: started,
    finished_at: finished,
  }
}

// Wiersze o nieprawidłowym kształcie są pomijane, zamiast psuć cały ranking
export function toSessionRows(raw: unknown): SessionRow[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((r) => {
    const row = toSessionRow(r)
    return row ? [row] : []
  })
}

export function toSessionState(raw: unknown): SessionState | null {
  if (!isRaw(raw)) return null
  const teamName = text(raw.team_name)
  const currentIdx = count(raw.current_idx)
  const score = count(raw.score)
  const correctCount = count(raw.correct_count)
  const startedAt = text(raw.started_at)
  const finishedAt = nullableText(raw.finished_at)
  if (
    teamName === null || currentIdx === null || score === null ||
    correctCount === null || startedAt === null || finishedAt === undefined
  ) {
    return null
  }
  return { teamName, currentIdx, score, correctCount, startedAt, finishedAt }
}

export function toAnswerResult(raw: unknown): AnswerResult | null {
  if (!isRaw(raw)) return null
  const earned = count(raw.earned)
  const attempts = count(raw.attempts)
  const currentIdx = count(raw.current_idx)
  const score = count(raw.score)
  const correctCount = count(raw.correct_count)
  const finishedAt = nullableText(raw.finished_at)
  if (
    typeof raw.correct !== 'boolean' || earned === null || attempts === null ||
    currentIdx === null || score === null || correctCount === null || finishedAt === undefined
  ) {
    return null
  }
  return {
    correct: raw.correct,
    earned,
    attempts,
    currentIdx,
    score,
    correctCount,
    finishedAt,
  }
}