import { supabase } from './supabase'
import type { SessionRow } from './ranking'
import type { AnswerResult, SessionState } from '../types/game'
import { toAnswerResult, toSessionRows, toSessionState } from './sessionMap'

export interface RouteInfo {
  id: string
  code: string
  title: string
  pointCount: number
}

async function ensureSignedIn() {
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw error
}

export async function createSession(routeId: string, teamName: string): Promise<string> {
  await ensureSignedIn()
  const { data, error } = await supabase.rpc('start_session', {
    p_route: routeId,
    p_team: teamName,
  })
  if (error) throw error
  return data as string
}

function resultOrThrow(raw: unknown): AnswerResult {
  const result = toAnswerResult(raw)
  if (!result) throw new Error('Nieprawidłowa odpowiedź serwera')
  return result
}

export async function submitAnswer(
  sessionId: string,
  pointId: string,
  given: string | number | null,
  skip = false
): Promise<AnswerResult> {
  const { data, error } = await supabase.rpc('submit_answer', {
    p_session: sessionId,
    p_point: pointId,
    p_given: given ?? undefined,
    p_skip: skip,
  })
  if (error) throw error
return resultOrThrow(data)
}

export async function submitPhoto(
  sessionId: string,
  pointId: string,
  image: string
): Promise<AnswerResult> {
  const { data, error } = await supabase.rpc('submit_photo', {
    p_session: sessionId,
    p_point: pointId,
    p_image: image,
  })
  if (error) throw error
  return resultOrThrow(data)
}

export async function fetchSessionState(id: string): Promise<SessionState | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('team_name, current_idx, score, correct_count, started_at, finished_at')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const state = toSessionState(data)
  if (!state) throw new Error('Nieprawidłowy stan sesji z serwera')
  return state
}

export async function loadRouteInfo(code: string): Promise<RouteInfo> {
  const { data: route, error } = await supabase
    .from('routes')
    .select('id, code, title')
    .eq('code', code)
    .maybeSingle()
  if (error) throw error
  if (!route) throw new Error('Nie znaleziono trasy o takim kodzie.')

  const { count, error: countError } = await supabase
    .from('points')
    .select('id', { count: 'exact', head: true })
    .eq('route_id', route.id)
  if (countError) throw countError

  return { id: route.id, code: route.code, title: route.title, pointCount: count ?? 0 }
}

export async function fetchSessions(routeId: string): Promise<SessionRow[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, team_name, current_idx, score, correct_count, started_at, finished_at')
    .eq('route_id', routeId)
  if (error) throw error
  return toSessionRows(data)
}

export function subscribeSessions(routeId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`ranking:${routeId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'sessions', filter: `route_id=eq.${routeId}` },
      onChange
    )
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}

export async function unlockPoint(sessionId: string, token: string): Promise<void> {
  const { error } = await supabase.rpc('unlock_point', { p_session: sessionId, p_token: token })
  if (error) throw error
}

export { isGameClosed, isPointLocked } from './rpcError'