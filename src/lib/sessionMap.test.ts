import { describe, it, expect } from 'vitest'
import { toAnswerResult, toSessionRow, toSessionRows, toSessionState } from './sessionMap'

const row = {
  id: 's1',
  team_name: 'Ala',
  current_idx: 2,
  score: 20,
  correct_count: 2,
  started_at: '2026-11-29T10:00:00Z',
  finished_at: null,
}

describe('toSessionRow', () => {
  it('mapuje poprawny wiersz, także z finished_at równym null', () => {
    expect(toSessionRow(row)).toEqual(row)
    expect(toSessionRow({ ...row, finished_at: '2026-11-29T10:30:00Z' })?.finished_at).toBe(
      '2026-11-29T10:30:00Z'
    )
  })

  it('odrzuca wiersze o złym kształcie', () => {
    expect(toSessionRow(null)).toBeNull()
    expect(toSessionRow({ ...row, score: '20' })).toBeNull()
    expect(toSessionRow({ ...row, id: 5 })).toBeNull()
    const { finished_at: _omit, ...withoutFinished } = row
    expect(toSessionRow(withoutFinished)).toBeNull()
  })
})

describe('toSessionRows', () => {
  it('pomija zepsute wiersze i znosi brak tablicy', () => {
    expect(toSessionRows([row, { nope: 1 }, row])).toHaveLength(2)
    expect(toSessionRows(null)).toEqual([])
    expect(toSessionRows({})).toEqual([])
  })
})

describe('toSessionState', () => {
  it('mapuje nazwy kolumn bazy na stan gry', () => {
    expect(toSessionState(row)).toEqual({
      teamName: 'Ala',
      currentIdx: 2,
      score: 20,
      correctCount: 2,
      startedAt: '2026-11-29T10:00:00Z',
      finishedAt: null,
    })
    expect(toSessionState({ ...row, current_idx: 'x' })).toBeNull()
  })
})

describe('toAnswerResult', () => {
  const ok = {
    correct: true,
    earned: 10,
    attempts: 1,
    current_idx: 1,
    score: 10,
    correct_count: 1,
    finished_at: null,
  }

  it('mapuje odpowiedź funkcji submit_answer', () => {
    expect(toAnswerResult(ok)).toEqual({
      correct: true,
      earned: 10,
      attempts: 1,
      currentIdx: 1,
      score: 10,
      correctCount: 1,
      finishedAt: null,
    })
  })

  it('odrzuca niepełną odpowiedź', () => {
    expect(toAnswerResult({ ...ok, correct: 'tak' })).toBeNull()
    expect(toAnswerResult({ ...ok, earned: undefined })).toBeNull()
    expect(toAnswerResult(undefined)).toBeNull()
  })
})