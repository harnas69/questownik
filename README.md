# Questownik

Miejska gra terenowa dla klas. Nauczyciel tworzy trasę z punktami na mapie, uczniowie (bez zakładania kont) odblokowują zadania na miejscu przez GPS albo kod QR, a wyniki widać w rankingu na żywo.

## Funkcje

**Dla uczniów (bez konta)**
- Dołączenie kodem gry, linkiem albo kodem QR, praca w drużynie.
- Mapa z pozycją i celem, odległość do punktu, odblokowanie zadania przez GPS lub zeskanowanie kodu QR.
- Zadania: quiz, pytanie otwarte, kod z tabliczki, zdjęcie, informacja.
- Ranking na żywo z podium, ekran końcowy z miejscem drużyny.
- Instalacja jako aplikacja (PWA), ciągłość gry po utracie zasięgu.

**Dla nauczycieli (konto: Google lub e-mail)**
- Edytor tras: mapa, wyszukiwarka adresów, współrzędne, szkic zapisywany automatycznie.
- Trasy (szablony) i gry uruchamiane z nich: jedna trasa, wiele gier z osobnym kodem i rankingiem.
- Panel gry: wyniki, statystyki zadań, zatwierdzanie zdjęć, kody QR do wydruku, eksport CSV.
- Biblioteka tras innych nauczycieli: wyszukiwanie, filtry, kopiowanie, zgłaszanie nadużyć.

## Technologie

React 19, TypeScript, Vite, React Router, Leaflet (OpenStreetMap), Supabase (PostgreSQL, Auth, Realtime), Vitest, oxlint. Hosting: Vercel.

## Wymagania

- Node.js 20.19 lub nowszy
- Projekt Supabase (plan darmowy wystarcza)
- Opcjonalnie: klucze OAuth Google (logowanie przez Google)

## Szybki start

```bash
git clone https://github.com/harnas69/questownik.git
cd questownik
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# uzupełnij .env (patrz niżej)
npm run dev              # http://localhost:5173
```

### Zmienne środowiskowe

| Zmienna | Opis |
|---|---|
| `VITE_SUPABASE_URL` | adres projektu, np. `https://abcdefgh.supabase.co` (bez `/rest/v1/`) |
| `VITE_SUPABASE_ANON_KEY` | klucz publiczny: **anon** albo **publishable** |

Nigdy nie umieszczaj w aplikacji ani w repozytorium klucza `service_role` ani `secret`. Plik `.env` jest ignorowany przez Git.

### Baza danych (Supabase)

1. Utwórz projekt w Supabase.
2. W **SQL Editor** wykonaj plik [`supabase/schema.sql`](supabase/schema.sql) (tabele, funkcje RPC, zasady RLS).
3. **Authentication → Sign In / Providers**: włącz *Allow anonymous sign-ins* (gracze) oraz e-mail. Opcjonalnie włącz Google.
4. **Authentication → URL Configuration**: dodaj adres aplikacji i `http://localhost:5173/**` do *Redirect URLs*.

## Polecenia

| Polecenie | Działanie |
|---|---|
| `npm run dev` | serwer deweloperski (tylko tu działa `?debug=1` w grze) |
| `npm run build` | sprawdzenie typów i build produkcyjny do `dist/` |
| `npm run preview` | podgląd buildu (service worker działa tylko tu i na hostingu) |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run lint` | analiza kodu (oxlint) |

## Struktura katalogów

```
src/
  components/   komponenty interfejsu (gra, edytor, wspólne)
  lib/          logika bez React: API Supabase, geolokalizacja, walidacja, formatowanie
  pages/        strony (routing w main.tsx)
  styles/       style CSS podzielone na części (tokens, base, layout, ...)
  types/        typy TypeScript
public/         manifest PWA, service worker (sw.js), ikony
scripts/        skrypty pomocnicze
tests/          testy czytające pliki projektu (style, linki)
```

## Przepływ gry

1. Uczeń wpisuje kod gry (albo skanuje QR) i nazwę drużyny. Aplikacja loguje go anonimowo i tworzy sesję (`start_session`).
2. Trasa jest pobierana **bez poprawnych odpowiedzi** (leżą w osobnej, zamkniętej tabeli).
3. Zadanie odblokowuje się po wejściu w promień punktu (GPS liczony w przeglądarce) albo po zeskanowaniu tajnego kodu QR (sprawdza serwer).
4. Odpowiedź sprawdza serwer (`submit_answer`): punkty, kolejność i liczba prób są po jego stronie. Zdjęcia czekają na zatwierdzenie nauczyciela.
5. Ranking aktualizuje się przez Supabase Realtime.

## Przepływ nauczyciela

1. Logowanie, utworzenie **trasy** w edytorze (szablon z punktami i zadaniami).
2. **Uruchom grę** z trasy: powstaje gra z własnym kodem i kopią zadań (późniejsza edycja trasy nie psuje trwających gier).
3. **Panel gry**: kod i QR do udostępnienia, wyniki na żywo, ocena zdjęć, arkusz kodów QR, zakończenie gry, czyszczenie wyników.
4. Opcjonalnie: publikacja trasy w bibliotece dla innych nauczycieli.

## Bezpieczeństwo

- Row Level Security na wszystkich tabelach. Klient czyta bezpośrednio tylko dane publiczne (trasy, punkty bez odpowiedzi, sesje do rankingu).
- Operacje wrażliwe idą przez funkcje `security definer` (sprawdzanie odpowiedzi, zdjęcia, panel nauczyciela, biblioteka).
- Poprawne odpowiedzi i kody QR leżą w tabelach bez uprawnień dla ról `anon` i `authenticated`.
- Zdjęcia są zmniejszane, a metadane (w tym lokalizacja) usuwane po stronie przeglądarki.

## Dane zewnętrzne

Kafelki mapy © współtwórcy [OpenStreetMap](https://www.openstreetmap.org/copyright). Wyszukiwarka adresów: Nominatim (limit 1 zapytania na sekundę).