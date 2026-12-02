import type { RpcErrorKind } from './rpcError'

// Komunikat dla gracza po nieudanym odblokowaniu punktu kodem QR
export function unlockMessage(kind: RpcErrorKind, pointIndex: number): string {
  switch (kind) {
    case 'wrong-code':
      return 'Nieprawidłowy kod. Upewnij się, że skanujesz kartkę z właściwego miejsca.'
    case 'other-point':
      return `To kod z innego punktu. Teraz szukasz kodu dla punktu ${pointIndex + 1}.`
    case 'closed':
    case 'finished':
      return 'Nauczyciel zakończył tę grę.'
    case 'network':
      return 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.'
    default:
      return 'Nie udało się sprawdzić kodu. Spróbuj ponownie za chwilę.'
  }
}