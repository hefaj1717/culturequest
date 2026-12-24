# CultureQuest

Aplikacja mobilna, która zamienia udział w kulturze miasta w grę: studenci chodzą na wydarzenia,
robią check-in kodem QR, zbierają XP i pieczątki w paszporcie, odbierają nagrody w kawiarniach
partnerskich, a uczelnie rywalizują w rankingu. Pilot: Lublin (potem Leuven, Lublin 2028 – ESK).
Model: B2B2C – płacą miasto, instytucje i partnerzy, studenci używają za darmo.

Pełny plan, specyfikacja ekranów i etapy: **`docs/PLAN.md`**. Przeczytaj odpowiednią sekcję
przed każdym zadaniem. Ten plik zawiera tylko zasady obowiązujące zawsze.

To jest przebudowa od zera starej wersji (`github.com/hefaj1717/culture-connect`). Starej wersji
używamy wyłącznie jako źródła logiki SQL i wiedzy o domenie. **Nie kopiujemy kodu ekranów ani stylów.**

## Decyzje produktowe (ustalone)

- Nazwa: **CultureQuest**.
- Dwie wartości: **XP** (poziom i ranking, nigdy nie maleje) oraz **żetony** (wydawane na nagrody).
  Żetony pokazujemy tylko w profilu, przy nagrodach i jako nagrodę na ekranie sukcesu
  check-inu („+50 XP · +5 żetonów”). W kodzie: `xp`, `tokens`.
- Mapa cieplna aktywności miasta **nie wchodzi** do MVP. Mapa wydarzeń z pinezkami – tak.
- Ranking uczelni: średnia XP na aktywnego studenta w danym miesiącu.
- Panel organizatora, partnera i admina to **osobna aplikacja webowa** (`apps/panel`), nie modale w aplikacji mobilnej.
- Języki: polski (domyślny) i angielski.

## Stack

- Monorepo: pnpm workspaces. `apps/mobile` (Expo, Expo Router, TypeScript strict),
  `apps/panel` (Next.js, App Router – dopiero w etapie 9), `packages/*`, `supabase/`.
- Dane z serwera: TanStack Query (z zapisem cache na dysku). Stan lokalny: Zustand (tylko UI).
- Listy: `@shopify/flash-list`. Obrazy: `expo-image` + blurhash. Animacje: Reanimated. Wibracje: `expo-haptics`.
- Formularze: react-hook-form + zod (schematy w `packages/validation`).
- Mapa: `react-native-maps` (Apple Maps na iOS, Google na Androidzie) + `supercluster`. Sieć: `@react-native-community/netinfo` (→ `onlineManager`).
- Tłumaczenia: i18next + expo-localization (pliki w `packages/i18n`).
- Backend: Supabase (Auth, Postgres z RLS, Edge Functions w Deno, Storage, Realtime).
- Monitoring: Sentry. Buildy: EAS Build, poprawki JS: EAS Update.
- Zanim dodasz zależność spoza tej listy: zapytaj i uzasadnij.

## Struktura `apps/mobile/src`

```
app/        trasy Expo Router – cienkie pliki, tylko składają ekran z features/
features/   events, quests, check-in, rewards, passport, leaderboard, profile, auth
            każdy: api.ts (zapytania), hooks.ts (TanStack Query), components/, *.test.ts
ui/         design system: Text, Button, Card, Chip, ListItem, Sheet, Screen, Image,
            EmptyState, Skeleton, ErrorState
theme/      tokens.ts, fonts.ts, useTheme.ts
lib/        supabase.ts, queryClient.ts, secureStorage.ts, sentry.ts
```

## Zasady kodu

- Kod, nazwy i komentarze po angielsku. Teksty widoczne dla użytkownika **tylko** przez `t('klucz')`,
  z tłumaczeniem PL i EN dodanym w tym samym kroku. Zero tekstów wpisanych w JSX.
- Plik ekranu maks. ~250 linii, komponent maks. ~150. Większy plik = podziel go.
- Ekrany nie importują `supabase`. Dane tylko przez hooki z `features/*/hooks.ts`.
- Ekrany, komponenty, hooki i logika używają typów domenowych w camelCase z `features/*/types.ts`.
  Wiersze z bazy i mocki (snake_case, typ `*Row`) mapujemy na nie **wyłącznie w `api.ts`**
  (funkcje `to*`, z testem). Daty zostają stringami ISO (cache zapisuje się jako JSON).
- Zero kolorów, rozmiarów fontów, odstępów i promieni wpisanych na sztywno poza `theme/`.
- Każdy ekran z danymi obsługuje 4 stany: ładowanie (Skeleton o wymiarach treści), pusty
  (EmptyState z jednym zdaniem i ewentualną akcją), błąd (z „Spróbuj ponownie”), dane.
- Nawigacja przez trasy. Modal tylko dla: skanera QR, kodu odbioru nagrody, potwierdzeń, arkusza filtrów.
- Typy bazy generowane: `supabase gen types typescript --local > packages/db-types/src/database.ts`
  po każdej migracji. Nie pisz typów tabel ręcznie.
- Akcje użytkownika (np. „Wybieram się”) z optymistyczną aktualizacją i wycofaniem przy błędzie.
- Nie używaj `any`. Nie wyłączaj reguł ESLint komentarzem bez wyjaśnienia.

## Design – zasady obowiązkowe

Cel: wygląda jak dobrze złożony miejski przewodnik albo program teatru, nie jak dashboard
ani szablon AI. Spokojnie, minimalistycznie, treść i zdjęcia prowadzą.

1. **Jeden akcent, jedno znaczenie.** Bordo (`accent`) tylko dla „trwa teraz” i jednej głównej
   akcji na ekranie. Liczby, rangi, nagłówki – kolor tekstu.
2. **Bez kart w kartach.** Maksymalnie jeden poziom karty. Sekcje oddziela odstęp lub linia 1 px.
3. **Słowa zamiast ikon.** „34 osoby się wybierają”, nie ikona ludzika i „34”. Ikony tylko jako
   przyciski: wstecz, szukaj, zamknij, powiadomienia, udostępnij, ustawienia, zakładki dolne.
4. **Nagłówki sekcji zwykłym tekstem** („Teraz w mieście”). Nigdy WERSALIKI z rozstrzeleniem.
5. **Jeden wypełniony przycisk na ekran.** Pozostałe: obrys albo sam tekst.
6. **Serif (Newsreader) tylko w tytułach ekranów i dużych kart, min. 20 px, nigdy w liczbach.**
   Liczby: Figtree z cyframi tabelarycznymi (`fontVariant: ['tabular-nums']`).
7. **Bez cieni w jasnym motywie** (wyjątek: dolny arkusz). Granice: 1 px `border`.
8. **Brak zdjęcia** = spokojna plansza w kolorze `surfaceAlt` z nazwą miejsca. Nigdy ten sam stock dla różnych rzeczy.
9. **Teksty piszemy jak człowiek z Lublina**, krótko i konkretnie. Nie: „Your city. Your adventure.”
   Tak: „Dziś wieczorem w Lublinie: 4 wydarzenia”. Polskie znaki zawsze („Skłodowska”).
10. Gdy nie wiesz, jak coś ma wyglądać: sprawdź `docs/PLAN.md` → „Ekrany”. Gdy tam nie ma – zapytaj.

### Tokeny (źródło prawdy: `apps/mobile/src/theme/tokens.ts`)

| Token | Jasny | Ciemny |
| --- | --- | --- |
| background | #FAF6F0 | #17171C |
| surface (karta) | #FFFFFF | #212127 |
| surfaceAlt | #F2ECE3 | #2A2A31 |
| border | #E8E0D5 | #2E2E36 |
| text | #1E1E24 | #F4EEE6 |
| textSecondary | #5B6670 | #A9B4BA |
| textMuted (tylko placeholder/nieaktywne) | #7A838C | #7F8A90 |
| primary (przyciski, linki) | #4F6874 | #9DB4BF |
| onPrimary | #FFFFFF | #17171C |
| accent (trwa teraz, główna akcja) | #A63446 | #D46A79 |
| onAccent | #FFFFFF | #17171C |
| success | #2F7373 | #6FB8B5 |
| gold / silver / bronze | #8A6A2B / #626E76 / #8C5A3A | #E4C36D / #BCCBD0 / #D4A47D |
| danger | #B42318 | #F97066 |

Typografia (`@expo-google-fonts/newsreader`, `@expo-google-fonts/figtree`, tylko te wagi):

| Styl | Font | Rozmiar/interlinia | Waga |
| --- | --- | --- | --- |
| display | Newsreader | 32/38 | 500 |
| title | Newsreader | 24/30 | 500 |
| heading | Figtree | 20/26 | 600 |
| itemTitle | Figtree | 17/22 | 600 |
| body | Figtree | 16/24 | 400 |
| secondary | Figtree | 14/20 | 400 |
| label (przyciski, filtry) | Figtree | 15/20 | 600 |
| caption | Figtree | 12/16 | 500 |
| number | Figtree tabular | 40/44 | 600 |

Odstępy: 4, 8, 12, 16, 20, 24, 32, 48. Margines ekranu: 20. Promienie: karta i zdjęcie 14,
przycisk i pole 12, chip – pełny. Przycisk: wysokość 48. Pole dotyku min. 44×44.
Ruch: 200–250 ms, sprężyny bez odbicia, respektuj `reduceMotion`.
Ikony: jeden zestaw – `phosphor-react-native`, waga „regular”, 22 px w zakładkach, 20 w przyciskach.
Kontrast tekstu min. 4,5:1 (WCAG AA). Teksty skalują się do 130% bez łamania układu.

## Bezpieczeństwo – zasady obowiązkowe

- **Telefonowi nie ufamy.** XP, żetony, check-iny, odbiory nagród, miejsca w rankingu zmienia
  wyłącznie Postgres w funkcjach `SECURITY DEFINER`. Aplikacja tylko wywołuje RPC.
- Każda funkcja `SECURITY DEFINER`: `SET search_path = ''`, pełne nazwy (`public.tabela`),
  na początku sprawdzenie `auth.uid()` i roli, `REVOKE EXECUTE ... FROM public, anon`.
- RLS włączony na każdej tabeli, domyślnie zabronione. Każda polityka ma test pgTAP w `supabase/tests/`.
- Role z tabeli `user_roles`, **nigdy** z `user_metadata` (użytkownik może je zmienić).
- Check-in: rotujący QR (HMAC z sekretem wydarzenia, okna 30 s, akceptuj bieżące i poprzednie),
  GPS do 150 m przy dokładności ≤100 m, okno czasowe wydarzenia ±30 min, unikalny indeks
  (user, event), limit 10 prób/min. Do bazy zapisujemy odległość, nie współrzędne.
- Odbiór nagrody: blokada żetonów + jednorazowy kod na 5 min, potwierdza partner.
- Sesja w aplikacji szyfrowana (klucz AES w `expo-secure-store`, wzorzec LargeSecureStore).
- Klucze zewnętrzne (Google Places, push) tylko w Edge Functions. W aplikacji wolno mieć
  wyłącznie `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
  Wyjątki (publiczne z założenia): `EXPO_PUBLIC_SENTRY_DSN` (bez DSN Sentry jest wyłączony),
  `EXPO_PUBLIC_TURNSTILE_SITE_KEY` (klucz witryny CAPTCHA; sekret Turnstile tylko w Supabase) oraz flagi
  `EXPO_PUBLIC_AUTH_APPLE` / `EXPO_PUBLIC_AUTH_GOOGLE`. Token do wysyłania sourcemap (`SENTRY_AUTH_TOKEN`)
  tylko w sekretach EAS.
  Wyjątek: klucz Google Maps SDK dla Androida (`GOOGLE_MAPS_ANDROID_API_KEY`, zmienna EAS czytana przez
  `app.config.ts`) trafia do APK z założenia – Google czyta go z manifestu. Musi być ograniczony w Google Cloud
  do pakietu `pl.culturequest.app` i SHA-1 klucza podpisu, tylko do Maps SDK for Android.
- Sesja w aplikacji: `apps/mobile/src/lib/secureStorage.ts` (LargeSecureStore). Klient Supabase tylko przez
  `getSupabase()` z `lib/supabase.ts` i tylko w `features/*/api.ts`.
- Kody 6-cyfrowe (potwierdzenie e-maila, reset hasła, e-mail studencki) zamiast linków – linki do Expo Go
  psują się przy zmianie IP. Kod na e-mail studencki wydaje wyłącznie `service_role` (Edge Function
  `student-email-code`); aplikacja nigdy go nie widzi.
- Dane z mocków (`features/*/mock.ts`) tylko w trybie „Pomiń logowanie” (`usesMockData()` w `lib/mockApi.ts`).
  Zalogowany użytkownik nigdy nie widzi zmyślonych danych: sekcja bez backendu jest dla niego ukryta albo pusta.
- Język i motyw: `lib/preferences.ts` (AsyncStorage `cq.device-preferences.v1`), poza `clearUserData()` – zostają po
  wylogowaniu. Usunięcie konta: `delete_my_account` (0006) + `forgetDeletedAccount()`; pliki ze Storage usuwa aplikacja
  przez API Storage (baza nie może kasować `storage.objects`).
- Cache zapytań na dysku tylko dla kluczy z listy dozwolonych (`PERSISTED_QUERY_ROOTS` w
  `apps/mobile/src/lib/queryPersistence.ts`: events, quests, passport, profile, leaderboard).
  Nigdy kody odbioru nagród ani nic związanego z check-inem (blokuje to też filtr segmentów klucza).
  Nowy klucz na liście = świadoma decyzja + test. Przy wylogowaniu wywołaj `clearUserData()`
  (`apps/mobile/src/lib/queryClient.ts`) – czyści cache w pamięci i na dysku.
- `service_role` nigdy w aplikacji mobilnej ani w kodzie klienckim panelu.
- Upload: JPEG/PNG/WebP, max 5 MB, ścieżka `{user_id}/...`, usuwanie EXIF.
- Nie commituj `.env`. Przed commitem: `pnpm security:secrets`.
- Statystyki dla partnerów tylko zbiorcze, grupy < 10 osób ukryte.

## Baza danych

- Migracje tylko przez pliki w `supabase/migrations/` (`supabase migration new nazwa`). Nigdy ręcznie w panelu.
- Zmiana logiki w bazie = migracja + test pgTAP w tym samym kroku.
- Seed (`supabase/seed.sql`): realne miejsca w Lublinie, polskie nazwy z polskimi znakami.

## Komendy

```
pnpm install
pnpm --filter mobile start          # Expo Go: zeskanuj QR aparatem / w Expo Go (galeria: Profil → Ustawienia → Dla deweloperów)
pnpm --filter mobile start:dev-client  # dopiero gdy dojdzie moduł natywny spoza Expo Go
pnpm --filter mobile test           # Jest (aplikacja)
pnpm lint && pnpm typecheck         # cały monorepo
pnpm test                           # wszystkie testy jednostkowe
pnpm format                         # Prettier (CI sprawdza pnpm format:check)
pnpm security:secrets               # gitleaks: historia + zmiany w indeksie (przed commitem)
pnpm --filter mobile exec expo install <pakiet>   # dodawanie zależności zgodnych z SDK
supabase start                      # lokalny Supabase (Docker)
supabase db reset                   # migracje + seed od zera
supabase test db                    # testy pgTAP
supabase gen types typescript --local > packages/db-types/src/database.ts   # po każdej migracji
docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/scroll_test_events.sql   # +120 wydarzeń (test płynności)
docker exec -i supabase_db_culturequest psql -U postgres -d postgres -v venue=CSK -v hours=3 < supabase/seeds/field_test_event.sql   # wydarzenie „trwa teraz” (albo -v name=... -v lat=... -v lng=...)
docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/reward_test.sql   # barista partner@, 5 nagród, student@ do 120 żetonów (-v reset_cooldown=1 czyści jego odbiory)
docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/ranking_test.sql   # ranking: 3 uczelnie nad progiem 5, 1 pod (-v remove=1 usuwa)
pnpm --filter mobile env:cloud      # aplikacja przeciw culturequest-dev (.env.cloud → .env.local); env:local wraca. Potem start --clear
# Projekt w chmurze (culturequest-dev): docs/CLOUD_DEV.md; dane i konta testowe: supabase/seeds/cloud_dev.sql
pnpm qr:test                        # rotujący QR na laptopie (http://localhost:5174, konto organizatora); w aplikacji: Ustawienia → Dla deweloperów → Kod QR do testów
supabase functions serve places-search   # Edge Function lokalnie (sekrety: supabase/functions/.env)
docker run --rm -v "$PWD/supabase/functions":/fns -w /fns denoland/deno:2.1.4 deno test places-search student-email-code   # testy Deno
open http://127.0.0.1:54324              # Mailpit: kody z maili (rejestracja, reset hasła, e-mail studencki)
```

Uwagi:
- Telefon łączy się z lokalnym Supabase przez IP komputera w sieci (`apps/mobile/.env`, wzór w `.env.example`).
  Bez `.env` aplikacja startuje, a na ekranie logowania (tylko `__DEV__`) jest „Pomiń logowanie” – zakładki na mockach.
- Pracujemy na **Expo Go**. Nowa zależność natywna musi być w Expo Go (sprawdź `expo install --check`);
  jeśli nie jest – zapytaj, zanim ją dodasz. Instrukcje testowania na telefonie podawaj dla Expo Go.
- pnpm 12 blokuje skrypty instalacyjne zależności. Decyzje są w `pnpm-workspace.yaml` → `allowBuilds`.
- Ikony Phosphor importuj pojedynczo: `phosphor-react-native/src/icons/<Nazwa>` (pilnuje ESLint).
- W Jest Reanimated i worklets są podmienione na `apps/mobile/test/*Mock.ts*` – rozszerz mock,
  gdy komponent zacznie używać nowego API.

(Uzupełnij tę sekcję, jeśli komendy się zmienią.)

## Sposób pracy

- Pracujemy etapami z `docs/PLAN.md` → „Etapy budowy”. Jedno zadanie z listy etapu na raz.
- Przed większym zadaniem: krótki plan (pliki do zmiany, kolejność), potem implementacja.
- Po każdym zadaniu sam uruchamiasz: `pnpm lint`, `pnpm typecheck`, `pnpm test`, a jeśli ruszałeś
  bazę, także `supabase test db`. Naprawiasz błędy, zanim napiszesz, że gotowe.
- Do każdej nowej funkcji dopisujesz testy w tym samym kroku: logika – Jest, komponenty –
  React Native Testing Library, baza – pgTAP.
- Hook pre-commit (`scripts/pre-commit.mjs`, instalowany przez simple-git-hooks w `pnpm install`)
  sprawdza Prettier i ESLint na zmienionych plikach oraz typecheck i testy zmienionych pakietów
  (z zależnymi). Nie proponuj jego omijania: żadnego `--no-verify` ani `SKIP_SIMPLE_GIT_HOOKS`.
- Odhaczaj zrobione punkty w `docs/PLAN.md` (`- [x]`).
- Gdy coś w planie jest niejasne albo sprzeczne – zapytaj, nie zgaduj.

### Zasady gita

- Claude Code sam prowadzi całego gita: branch, commity, push, PR, pilnowanie CI, merge, usuwanie
  zmergowanego brancha i aktualizację lokalnego repo. Karol nie musi wpisywać komend gita.
- Każde zadanie ma własny branch (`feat/`, `fix/`, `chore/`, `docs/`), zakładany z aktualnego
  brancha etapu (np. `feat/etap-8`).
- Commity w formacie Conventional Commits (`feat(zakres): opis`, `fix: ...`, `chore: ...`).
- Przed commitem przechodzą lint, typecheck i testy (`pnpm lint`, `pnpm typecheck`, `pnpm test`,
  a przy zmianach w bazie `supabase test db`). Bez `--no-verify`.
- Każde zadanie kończy się commitem, pushem i PR.
- Push zawsze z nazwą brancha: `git push -u origin <branch>`.
- PR do brancha etapu Claude Code merguje sam, gdy CI przechodzi (lub lokalne testy, jeśli CI się
  nie uruchamia – obecnie CI działa tylko dla PR do `main`).
- PR do `main` Claude Code merguje sam dopiero, gdy CI przechodzi i Karol napisze na czacie, że test
  na telefonie jest OK. Przed tym podaje mu listę rzeczy do sprawdzenia.
- Na `main` nic nie trafia bezpośrednim pushem, tylko przez PR ze squash merge.
- Zakaz `--force` (także `--force-with-lease`), `git reset --hard` oraz `--amend` po pushu.
- Do zmiany brancha służy `git switch`. Przed odrzuceniem niezacommitowanych zmian trzeba zapytać Karola.
- Pliki `.env*` nigdy nie trafiają do commita.
- Przy konflikcie, którego rozwiązanie zmienia działanie aplikacji, albo przy ryzyku utraty zmian
  Claude Code pyta Karola prostym językiem.
- Po każdym zadaniu podaje krótko: co zrobił, link do PR, czy jest zmergowany i co Karol ma
  sprawdzić na telefonie.

## Definicja „gotowe”

- Działa na iOS i Androidzie, w jasnym i ciemnym motywie.
- Ma stany: ładowanie, pusty, błąd.
- Wszystkie teksty w PL i EN.
- Etykiety dostępności (`accessibilityLabel`, `accessibilityRole`) na elementach interaktywnych.
- Logika w bazie ma testy pgTAP. Lint, typecheck i testy przechodzą.
- Ekran zgadza się z zasadami designu powyżej (sprawdź listę 1–9).
