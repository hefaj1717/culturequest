# Etap 7 – raport i ustalenia (praca samodzielna)

> Po skróceniu kontekstu: najpierw przeczytaj ten plik. Gałąź `feat/etap-7`. Bez commitów, bez chmury,
> bez zmian w `.env*`, bez zmian w migracjach 0001–0005, bez nowych zależności, questów nie ruszamy.
> Po każdym zadaniu: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `supabase test db`.
> Pytań nie zadajemy: bezpieczniejsza opcja + wpis w „Decyzje do potwierdzenia”. 3 nieudane próby → opis tutaj, dalej.
> Nie piszemy, że coś działa na telefonie, jeśli tego nie widzieliśmy.

## Status zadań

| # | Zadanie | Status |
| --- | --- | --- |
| 1 | Migracja 0005 (nagrody), pgTAP 13, seed `reward_test.sql` | zrobione, commit użytkownika |
| 2 | Sekcja nagród w Profilu, szczegóły nagrody | zrobione, commit użytkownika |
| 0 | Ciemny ekran po zalogowaniu (iPhone, Expo Go, lokalna baza) | zrobione (przyczyna niepotwierdzona na telefonie) |
| 3 | Ekran kodu odbioru | zrobione |
| 4 | Tymczasowy ekran partnera (potwierdzanie) | zrobione |
| 5 | Ranking i profil uczelni + `ranking_test.sql` | zrobione |
| 6 | Ustawienia, część 1 | zrobione |
| 7 | Migracja 0006_account: eksport, usunięcie konta | zrobione |
| 8 | Dokumentacja: PLAN.md, CLOUD_DEV.md, CLAUDE.md | zrobione |
| 9 | Przegląd jakości etapu 7 | zrobione |
| 10 | `docs/etap-8-plan.md`, `docs/etap-9-plan.md` (bez kodu) | zrobione |

## Ustalenia (z rozmowy)

### Ogólne
- Zalogowany nigdy nie widzi mocków; mock tylko po „Pomiń logowanie” (`usesMockData()`).
- Teksty tylko przez `t()`, PL i EN w `packages/i18n`, poprawna odmiana (żeton/żetony/żetonów).
- 4 stany ekranu: ładowanie, pusty, błąd („Spróbuj ponownie”), dane; do tego offline.
- Nowe migracje z testami pgTAP. Typy: `supabase gen types typescript --local > packages/db-types/src/database.ts`.
- Profil organizatora przeniesiony do etapu 8 (zapisane w PLAN.md). Zmiana hasła → etap 10 (zapisane).
- Nagrody: tylko sekcja w Profilu, bez ekranu `/rewards`.
- Adres partnera: `organizations.address` (opcjonalny), godziny z okna dostępności nagrody; brak adresu = brak wiersza.

### Zadanie 3 – ekran kodu (modal `/reward/redeem/[id]` lub podobny)
- QR + 6 cyfr (Figtree tabular) + odliczanie 5:00 **na czasie serwera** (`server_now` z `redeem_reward_start` / `my_redemption`, offset do zegara telefonu).
- Przy zerze: najpierw sprawdź status jeszcze raz (`my_redemption`), dopiero potem „Kod wygasł”.
- Polling `my_redemption` co 3 s tylko przy otwartym modalu i aktywnej aplikacji; stop po zamknięciu, w tle i po stanie końcowym; po powrocie do aplikacji sprawdź od razu.
- Po potwierdzeniu: „Odebrane ✓”; odśwież nagrody i żetony (też po anulowaniu i wygaśnięciu).
- „Kod wygasł” + „Wygeneruj nowy” (tylko po stuknięciu). „Anuluj” jako przycisk tekstowy → `redeem_reward_cancel`.
- Zamknięcie modala NIE anuluje kodu. Powrót: „Pokaż kod” → `redeem_reward_start` zwraca ten sam kod (`duplicate`).
- `already_confirmed` z cancel → „Odebrane ✓”.
- Podwójne stuknięcie „Odbierz” = jedno żądanie, przycisk w stanie ładowania.
- Każdy błąd startu ma komunikat PL/EN: not_authenticated, not_allowed, rate_limited, reward_unavailable,
  reward_not_available_now, cooldown (z datą), out_of_stock, insufficient_tokens, try_again, brak internetu, nieoczekiwany. Po błędzie odśwież nagrody.
- Błąd pollingu nie chowa kodu; przy dłuższym braku sieci krótka informacja.
- „Masz aktywny kod” (lista i szczegóły) znika sam po `expires_at`, także na otwartym ekranie.
- QR ciemny na białym w obu motywach, prefiks inny niż `cq1` (check-in). Skaner check-inu pokazuje dla niego zrozumiały komunikat.
- Ekran nie gaśnie przy otwartym kodzie, jeśli bez nowej zależności (sprawdzić `expo-keep-awake` w zależnościach).
- Czytnik ekranu: kod cyfra po cyfrze, odliczanie nie ogłasza każdej sekundy.
- Kod nigdy w cache na dysku ani w logach (Sentry/console) – z testem.
- Stan offline: odbiór wymaga połączenia.
- Zdanie pod „Odbierz”: „Kod działa 5 minut. Odbierz go dopiero przy kasie.” (już jest).

### Zadanie 4 – ekran partnera (tymczasowy, do etapu 9)
- Widoczny tylko dla konta z rolą `partner` (link w Profilu); uprawnienia sprawdza baza (`redeem_reward_confirm`).
- Klawiatura numeryczna, 6 cyfr, wklejanie, blokada podwójnego wysłania.
- Po sukcesie nazwa nagrody dużym tekstem + „Następny kod”.
- Osobne komunikaty: invalid_code, code_expired, own_code, reward_unavailable, out_of_stock, insufficient_tokens, rate_limited, not_allowed, brak internetu.

### Zadanie 5 – ranking i profil uczelni
- Ekran `/ranking` z przełącznikiem „Ten miesiąc / Cały rok” (`university_ranking('month'|'year')`).
- Wiersz: miejsce, nazwa, średnie XP; top 3 cyfra miejsca gold/silver/bronze; moja uczelnia podświetlona (`surfaceAlt`) + „Twoja uczelnia”.
- Stany: nikt ≥5 → „W tym miesiącu żadna uczelnia nie ma jeszcze 5 aktywnych studentów”; moja poniżej progu → „X pojawi się w rankingu przy 5 aktywnych studentach” (bez liczby); niezweryfikowany e-mail → „Potwierdź e-mail studencki…” + link; brak uczelni → „Wybierz uczelnię”.
- **Poniżej progu 5 baza i aplikacja nie ujawniają liczby aktywnych studentów** (także `/university/[id]`).
- Sekcja rankingu na Głównej dla zalogowanych (prawdziwe dane).
- Profil uczelni `/university/[id]`: pełna nazwa, aktywni studenci (tylko gdy ≥ progu), miejsce w miesiącu i roku. Bez logo i bez historii podium.
- `supabase/seeds/ranking_test.sql`: idempotentny, ≥3 uczelnie powyżej progu i 1 poniżej, konta tylko `@culturequest.test`, opcja usunięcia danych, działa lokalnie i w chmurze dev.
- Znany problem (zostaje na MVP, opisać): XP przypisane według obecnej uczelni.

### Zadanie 6 – ustawienia, część 1 (`/settings`, ikona w Profilu)
- Język (systemowy/PL/EN): i18next + AsyncStorage + `profiles.locale`.
- Motyw (systemowy/jasny/ciemny): zapis store w AsyncStorage (zustand `persist`).
- Motyw i język zostają po wylogowaniu; przy starcie nie miga zły motyw.
- Uczelnia i e-mail studencki: istniejące ekrany z `features/university` (w chmurze `mail_not_configured` – Resend nieskonfigurowany).
- Wyloguj przeniesione z dołu Profilu (`clearUserData()`).
- Pozycje dev (Komponenty, Kod QR do testów) w `__DEV__`.
- Powiadomienia → etap 8, zgody → etap 10 (nie pokazujemy).

### Zadanie 7 – migracja 0006_account
- `export_my_data()`: tylko dane zalogowanego (profil, e-maile, check-iny, RSVP, dzienniki XP i żetonów, odbiory, questy). Bez kodów odbioru, kodów z maili, danych innych osób. Udostępnianie przez `Share` z RN.
- `delete_my_account()`: SECURITY DEFINER, blokada kont z rolą organizer/partner/admin **w RPC**; usuwa `auth.users` (kaskada).
- Sprawdzić: czy kaskada uruchamia triggery piszące do `audit_log`; dane osobowe znikają także z wpisów powstałych w trakcie usuwania (test: brak e-maili i user_id w audit_log).
- Sprawdzić klucze obce bez kaskady, pliki w Storage, czy usunięcie odbiorów nie zwiększa stanu magazynu; opisać, co tracą statystyki partnera.
- Modal: jasny opis, co zniknie, że nie da się cofnąć. Bez hasła. Kontakt: jeśli brak adresu w repo – „Skontaktuj się z nami” bez adresu i zgłosić.
- Po usunięciu: wyczyść sesję lokalną i cache, także gdy wylogowanie na serwerze zwróci błąd.
- Testować tylko na lokalnych kontach.

### Zadanie 8 – dokumentacja
- PLAN.md (odhaczenia etapu 7), CLOUD_DEV.md (seedy reward_test/ranking_test, test odbioru), CLAUDE.md (komendy).

## Wyniki zadań

### Zadanie 0 – ciemny ekran po zalogowaniu

**Przyczyny nie potwierdziłem na telefonie** (na Macu nie ma Xcode ani symulatora iOS, a logów z telefonu nie ma).
Wykluczone: baza i seed. Zalogowałem się przez REST do lokalnego Supabase jako `student@` i sprawdziłem
`profiles` (zapytanie bramki), `get_my_profile`, `my_rewards`, `my_passport`: wszystkie zwracają 200.
IP w `.env` (192.168.1.108) zgadza się z IP Maca, `/auth/v1/health` odpowiada pod tym adresem.
Zmiany z zadania 2 w `_layout.tsx` (nowa trasa `reward/[id]`) niczego nie zmieniają przed pierwszym ekranem.

Najbardziej prawdopodobne wyjaśnienie: **brak wyjścia ze stanu „ładowanie” bramki**. Po zalogowaniu
`GatedStack` czekał na stan onboardingu (`profiles`) i w tym czasie zwracał `null`. Splash był już schowany
(wcześniej pokazany był ekran logowania), więc zostawało samo tło `#17171C`, czyli „ciemny ekran”. Gdy
zapytanie się nie kończyło, ekran zostawał taki na zawsze. Trzy możliwe powody wiszenia:
1. Zapytania do Supabase nie miały limitu czasu. Telefon z Wi-Fi bez drogi do serwera (np. Mac uśpiony,
   inna sieć, iOS bez zgody „Sieć lokalna” dla Expo Go po aktualizacji) czeka na system, czyli minutami.
2. NetInfo uznał telefon za offline (`isInternetReachable = false`, np. sieć bez dostępu do internetu).
   TanStack wtedy **wstrzymuje** zapytanie i bramka czeka bez końca. To samo dotyczyło logowania:
   mutacja w trybie `online` czekała z kręcącym się przyciskiem.
3. Błąd zapytania (np. stary token z chmury: PGRST301, opisany w pamięci jako „stale session”) dawał ekran
   z samym „Spróbuj ponownie”, bez „Wyloguj”. To nie jest ciemny ekran, ale też ślepy zaułek.

Poprawki (niezależnie od przyczyny):
- `lib/fetchWithTimeout.ts`: każde żądanie Supabase (auth, REST, RPC, functions) kończy się po 20 s.
  supabase-js zgłasza to jako błąd sieci, ekrany pokazują swój normalny komunikat. Test z fałszywymi timerami.
- `features/auth/gate.ts` → `gateView()`: zamiast `null` jest zawsze ekran bramki (`components/GateScreen.tsx`).
  - Najpierw cichy wskaźnik ładowania (pod splashem).
  - Po 10 s (`GATE_SLOW_MS`) komunikat, „Spróbuj ponownie” i „Wyloguj się”.
  - Od razu „Brak połączenia…” z tymi samymi przyciskami, gdy zapytanie wstrzymano z braku sieci.
  - Błąd sprawdzenia konta: komunikat i oba przyciski. To rozwiązuje też ślepy zaułek ze starym tokenem.
- Splash chowa się zawsze, gdy jest coś do pokazania (także po 10 s czekania na sesję).
- Mutacje auth mają `networkMode: 'always'`: bez sieci logowanie kończy się szybko komunikatem „Brak połączenia.
  Sprawdź internet.”, a przy milczącym serwerze po 20 s (limit czasu). `AbortError` mapowany na `network`.
- `signOut()` nie może zawisnąć: serwer ma 8 s, potem sesja jest usuwana z telefonu
  (`forgetSessionOnPhone`), cache czyszczony, status `signedOut`.
- „Spróbuj ponownie” przy nieznanej sesji czyta ją jeszcze raz (`reloadSession`).
- Testy: `gate.test.ts` (gateView), `GateScreen.test.tsx`, `useAppGate.test.tsx` (wiszące zapytanie → „slow”
  po 10 s, offline → „offline” od razu, błąd → „error”), `auth.test.ts` (wylogowanie przy milczącym serwerze),
  `authLogic.test.ts` (timeout → network), `fetchWithTimeout.test.ts`.

Na telefonie (do sprawdzenia przez Ciebie): jeśli ciemny ekran wróci, po 10 s powinien pokazać się komunikat
z przyciskami. Jego treść powie, która z trzech przyczyn zachodzi: „trwa dłużej” to 1, „Brak połączenia” to 2,
„Nie udało się wczytać” to 3.

### Zadanie 3 – ekran kodu

- **Trasa i pliki:** modal `reward/redeem/[id]` (`fullScreenModal`, jak skaner), `features/rewards/RedeemScreen.tsx`,
  `components/RedeemCode.tsx` (QR i cyfry), `components/RedeemOutcome.tsx` (odebrane, wygasł, błąd startu).
- **Start:** „Odbierz” i „Pokaż kod” w szczegółach wołają `useStartRedemption().start()`.
  - Blokada na refie: dwa stuknięcia przed kolejnym renderem dają jedno żądanie. Złapał to test.
  - Przycisk jest w stanie ładowania. Po sukcesie modal się otwiera, a błąd pokazuje się pod przyciskiem.
  - Po sukcesie i po błędzie odświeżane są nagrody i żetony.
- **Komunikaty błędów:** każdy błąd `redeem_reward_start` ma osobny komunikat PL/EN (`rewards.redeemError.*`),
  w tym limit prób i brak internetu. Brak internetu to `RedeemError('network')`, a mutacja ma `networkMode: 'always'`.
- **Kod w pamięci:** kod leży w cache pod `['rewards','redemption','code',rewardId]`. Filtr trwałego cache go nie
  zapisze (zły korzeń i segment `redemption`) – test `codeCache.test.ts`. Po zamknięciu modala klucz jest usuwany
  (`useForgetCodeOnClose`), blokada na serwerze zostaje. Otwarty bez kodu w pamięci, modal raz woła start,
  który zwraca działający kod (`duplicate`).
- **Odliczanie:** liczone na zegarze serwera (`server_now` ze startu i z każdego `my_redemption`, offset do
  zegara telefonu). Test: serwer godzinę do przodu, a ekran nadal pokazuje 5:00.
- **Polling:** `my_redemption` co 3 s.
  - Działa tylko, gdy modal jest otwarty (jedyny obserwator) i aplikacja na pierwszym planie
    (`refetchIntervalInBackground: false`, focus z AppState). Po powrocie do aplikacji sprawdza od razu.
  - Kończy się w stanie końcowym. Przy zerze najpierw jeszcze jedno zapytanie, dopiero potem „Kod wygasł”.
    Potwierdzenie w ostatniej sekundzie wygrywa – jest na to test.
  - Błąd pollingu nie chowa kodu. Po około 9 s bez odpowiedzi (albo od razu offline) pojawia się
    „Brak połączenia. Kod nadal działa…”.
- **Wygaśnięcie i anulowanie:**
  - „Wygeneruj nowy” tylko po stuknięciu (test: brak startu przez 30 s po wygaśnięciu).
  - Zamknięcie (X) nie anuluje, robi to tylko „Anuluj kod”. Odpowiedź `already_confirmed` daje „Odebrane ✓”.
  - Po potwierdzeniu, anulowaniu i wygaśnięciu odświeżane są nagrody i żetony. Potwierdzenie daje też wibrację
    i ogłoszenie dla czytnika ekranu.
- **„Masz aktywny kod” znika sam:** `rewardState(…, now)` pomija kod po `expires_at` (`useNow(5000)`), a
  `useRefreshAtCodeExpiry` pobiera listę sekundę po wygaśnięciu.
- **QR:** `cqr1.<6 cyfr>`, ciemny na białym w obu motywach (tokeny `qrDark`/`qrLight`). Skaner check-inu
  rozpoznaje go i mówi: „To kod odbioru nagrody. Pokazujesz go przy kasie, nie skanujesz.” (test).
- **Czytnik ekranu:** kod jest czytany jako „Kod odbioru: 0 4 8 2 1 3”. Odliczanie nie jest regionem na żywo,
  więc nie ogłasza każdej sekundy.
- **Brak kodu w logach:** test sprawdza `console.*` przez cały przepływ. `RedeemError.message` zawiera tylko powód.
  Sentry lokalnie jest wyłączony (bez DSN), a jego okruszki HTTP nie zawierają treści odpowiedzi.
- **Ekran nie gaśnie: NIE zrobione.** Wymagałoby `expo-keep-awake`. Pakiet jest tylko pośrednio (przez `expo`) w
  `node_modules/.pnpm`, a użycie go to wpis w `package.json`, czyli nowa zależność. Patrz „Decyzje”.
- **Testy:** `redeemLogic.test.ts`, `redeemApi.test.ts`, `RedeemScreen.test.tsx` (12), `codeCache.test.ts`,
  rozszerzone `logic.test.ts` i `RewardDetailsScreen.test.tsx`, a w `CheckInScreen.test.tsx` kod nagrody.

### Zadanie 4 – ekran partnera

- **Trasa i pliki:** `partner/confirm`, `features/partner/*` (api, hooks, logic, PartnerConfirmScreen, components/ConfirmSuccess).
- **Wejście:** przycisk „Potwierdzanie odbiorów” w profilu (obrys), tylko gdy `user_roles` ma rolę `partner` (klucz
  `['partner','isPartner']`, tylko w pamięci). Ekran sam też to sprawdza i dla innej roli pokazuje „Ten ekran jest dla
  kont partnerów.”. O uprawnieniu decyduje baza: `redeem_reward_confirm` sprawdza rolę partnera i członkostwo w
  organizacji nagrody (pgTAP w `05_rewards.sql`: student → not_allowed, inny partner → invalid_code).
- **Pole:** systemowa klawiatura numeryczna (`TextField kind="otp"`, autouzupełnianie kodu). Wklejenie
  „482 913”, „48-29-13” albo całego `cqr1.482913` daje 6 cyfr. Przycisk działa dopiero przy 6 cyfrach.
  Blokada podwójnego wysłania na refie (test: dwa stuknięcia = jedno RPC).
- **Sukces:** „Odbiór potwierdzony”, nazwa nagrody dużym serifem (display), „Następny kod” czyści pole i ustawia na nim kursor.
- **Komunikaty:** osobne dla zły kod, wygasł, własny kod, nagroda wycofana (z nazwą; hold zwolniony), skończyła się,
  za mało żetonów, limit prób, brak uprawnień, offline (przycisk wyłączony, a RPC nie idzie).
- Skaner QR u partnera: nie zrobiony (skaner jest w panelu z etapu 9). Pole przyjmuje wklejony payload QR.

### Zadanie 5 – ranking i profil uczelni

- **Trasy:** `leaderboard` (przełącznik „Ten miesiąc / Cały rok”, `SegmentedControl`) i `university/[id]`.
  Wiersz `RankRow`: miejsce (złoto/srebro/brąz cyfrą, bez medali), nazwa, średnia XP. Twoja uczelnia ma tło
  `surfaceAlt` i podpis „Twoja uczelnia”. Ten sam wiersz jest na Głównej.
- **Główna:** sekcja „Uczelnie w tym miesiącu” pokazuje teraz dane z `university_ranking` także zalogowanym
  (wcześniej tylko mock w trybie bez logowania). „Pełny ranking” prowadzi do `/leaderboard`, a wiersz do profilu uczelni.
- **Bez nowej migracji:** `university_ranking` (0001) już pomija uczelnie poniżej
  `private.ranking_min_active_students()` = 5. Profil uczelni bierze nazwę z `universities` (ta tabela nie ma żadnych
  liczb), a miejsce, średnią i liczbę aktywnych tylko z rankingu. Uczelnia poniżej progu dostaje zdanie „ma mniej
  niż 5 aktywnych studentów, więc nie ma jej w rankingu”, bez liczby. Test ekranu sprawdza, że żadna liczba studentów
  się nie pojawia.
- **pgTAP (`07_ranking_profile.sql`, +2):** członek uczelni poniżej progu nie widzi jej w rankingu, a z
  `user_university_memberships` widzi tylko swój wiersz (nie policzy studentów).
- **Historia podium:** nie ma jej (baza nie ma sezonów), sekcji nie ma też w kodzie. Logo uczelni: tabela nie ma
  kolumny, więc ekran pokazuje tylko nazwę.
- **Seed `supabase/seeds/ranking_test.sql`:**
  - 21 kont `ranking-test-NN@culturequest.test` (id `21000000-…`), **bez hasła**, więc nie da się na nie zalogować;
  - UMCS 7, KUL 6, Politechnika 5, Uniwersytet Przyrodniczy 3 (poniżej progu), plus czwarta uczelnia `up`
    (prawdziwa nazwa, bez domeny e-mail);
  - XP raz na miesiąc (`ranking_test:YYYY-MM`), więc ponowne uruchomienie niczego nie dubluje;
  - `-v remove=1` usuwa te konta i `up`, jeśli nikt jej nie używa;
  - sprawdzone lokalnie: dodanie, drugie uruchomienie, usunięcie i ponowne dodanie. Jako student@ ranking pokazał
    KUL 171 / UMCS 162 (moja) / Politechnika 130, bez UP;
  - w chmurze nie uruchamiałem (zakaz). Polecenie jest w nagłówku pliku i w CLOUD_DEV.md.

### Zadanie 6 – ustawienia, część 1

- **Trasy:** `settings` (stos z nagłówkiem i przyciskiem wstecz), `settings/university`, `settings/student-email`,
  `settings/student-email-code`. Ekrany uczelni są te same co w onboardingu (`features/university`), inne są tylko
  kroki dalej: po wyborze wraca do ustawień albo idzie do e-maila studenckiego, gdy status to `pending`.
  Wejście przez ikonę „Ustawienia” w nagłówku Profilu (wcześniej `notBuiltYet`).
- **Język i wygląd:** „Jak w telefonie / Polski / English” oraz „Jak w telefonie / Jasny / Ciemny”.
  - `lib/preferences.ts` zapisuje je w AsyncStorage pod kluczem `cq.device-preferences.v1`. `clearUserData()` tego
    klucza nie rusza, więc zostają po wylogowaniu (test).
  - `hydratePreferences()` startuje razem z aplikacją, a `RootLayout` nie renderuje niczego (splash zostaje), dopóki
    preferencje nie są wczytane. Dzięki temu nie ma mignięcia złego motywu ani języka. Zepsuty zapis daje
    ustawienia domyślne.
  - Język idzie też w tle do `profiles.locale` (kolumna z grantem, RLS na własny wiersz), żeby kody e-mail przychodziły
    w tym języku. Błąd tego zapisu nie zmienia nic na ekranie.
  - Przełącznik motywu w galerii komponentów (dev) też zapisuje.
- **Uczelnia:** nazwa i stan („Potwierdzona e-mailem studenckim” / „Czeka na potwierdzenie…” / „Punkty nie liczą się
  do rankingu uczelni”), „Zmień”. Przy `pending` jest też wiersz „E-mail studencki – Dodaj”. Ładowanie, błąd
  i ponowienie dotyczą tylko tej sekcji. Zmiana uczelni odświeża profil i ranking („Twoja uczelnia”).
- **Wylogowanie** przeniesione z dołu Profilu do „Konto”. **Narzędzia dev** (galeria, kod QR) tylko w `__DEV__`,
  w sekcji „Dla deweloperów”. Profil ma na dole już tylko „Potwierdzanie odbiorów” dla partnera.
- **Co w chmurze wymaga poczty** (Resend/SMTP nieskonfigurowany):
  - e-mail studencki w ustawieniach: Edge Function `student-email-code` bez `MAILPIT_URL` i dostawcy zwraca
    `not_configured`, więc w culturequest-dev kod nie przyjdzie, a ekran pokaże błąd;
  - kody rejestracji i resetu hasła: wbudowany SMTP Supabase wysyła je tylko do adresów członków zespołu projektu;
  - język, wygląd, zmiana uczelni na „Nie studiuję” albo na uczelnię rozpoznaną po adresie logowania działają bez poczty.
- **Testy:** `lib/preferences.test.ts` (5), `features/settings/SettingsScreen.test.tsx` (6), Profil (ustawienia,
  brak wylogowania, partner).

### Zadanie 7 – migracja 0006_account

- **Migracja `supabase/migrations/0006_account.sql`** (numer 0006 był wolny):
  - obie funkcje są SECURITY DEFINER z `search_path=''`, sprawdzają `auth.uid()` i mają `REVOKE` od public i anon;
  - `export_my_data()`: e-mail logowania, profil, role, uczelnia z e-mailem studenckim, check-iny (wydarzenie,
    miejsce, odległość), próby check-inu, RSVP, dzienniki XP i żetonów, odbiory nagród, questy, obserwowani,
    powiadomienia;
  - eksport **nie zawiera**: kodów odbioru, `confirmed_by` (barista), skrótów kodów e-mail
    (`student_email_verifications`), liczników limitów, audit_log ani danych innych osób.
- **`delete_my_account()`:**
  - odmawia (`staff_account`) kontom z rolą organizer, partner lub admin **oraz** członkom organizacji bez roli;
  - odmawia (`files_remain`), gdy w Storage zostały pliki użytkownika: Supabase blokuje `DELETE` na
    `storage.objects` triggerem `protect_delete` (osierocone pliki), więc pliki usuwa aplikacja przez API Storage
    (`avatars/{user_id}/…`) przed wywołaniem RPC;
  - potem `delete from auth.users`, a dalej kaskada przez `profiles` na wszystkie tabele osobowe.
- **Klucze obce:**
  - wszystkie tabele osobowe mają `on delete cascade`;
  - `set null` jest tylko w `events/quests/rewards.created_by/reviewed_by`, `reward_redemptions.confirmed_by`
    i `quest_stop_completions.check_in_id`; dotyczy to kont pracowników (zablokowanych) albo wierszy usuwanych
    tą samą kaskadą;
  - `audit_log` nie ma kluczy obcych.
- **audit_log:** kaskada usuwa `user_roles`, więc trigger dopisuje wpis `delete` z `user_id`. Starsze wpisy
  członkostwa zawierają e-mail studencki. Po usunięciu funkcja kasuje każdy wpis, gdzie użytkownik jest aktorem albo
  wierszem, albo gdzie jego id lub któryś e-mail (logowania, studencki, oczekujący) występuje w `old_data`/`new_data`.
  Test sprawdza, że przed usunięciem takie wpisy są, a po nim nie ma żadnego. Wpisy innych osób zostają.
- **Stany magazynowe:** usunięcie potwierdzonego odbioru nie zmienia `stock` (zszedł przy potwierdzeniu, nic go nie
  oddaje). Usunięty kod oczekujący zwalnia sztukę, bo `stock_left` liczy tylko żywe kody. Oba przypadki mają test.
- **Co tracą statystyki partnera i miasta:**
  - znikają potwierdzone odbiory tej osoby, więc liczba wydanych nagród w historii spada, a stan magazynu nie;
  - znikają jej check-iny (frekwencja wydarzeń i miejsc) i RSVP (`going_count` spada, jest test);
  - uczelnia traci aktywnego studenta w rankingu;
  - jeśli statystyki mają przetrwać usunięcie kont, w etapie 9 potrzebna jest anonimowa tabela zbiorcza (np. dzienne
    liczniki) zapisywana w chwili zdarzenia.
- **pgTAP `14_account.sql` (31 asercji):** granty, search_path, brak użytkownika, zakres eksportu i brak kodów,
  odmowa dla 4 rodzajów kont pracowników i przy plikach, a po usunięciu: auth, profil, tabele, audit, magazyn,
  kod oczekujący, `going_count` oraz to, że inny student jest nietknięty.
- **Aplikacja:**
  - ustawienia → „Konto”: „Wyloguj się” (obrys), „Pobierz moje dane” (tekst; JSON przez systemowy arkusz
    `Share`), „Usuń konto” (tekst w kolorze `danger`);
  - modal `settings/delete-account` bez hasła pokazuje, co zniknie i że tego nie da się cofnąć, ma czerwony przycisk
    „Usuń konto na zawsze” i „Nie usuwaj”;
  - offline przycisk jest wyłączony i ekran mówi dlaczego;
  - konto pracownika dostaje komunikat „…usuwamy ręcznie. Skontaktuj się z nami.”. **W repo nie ma adresu
    kontaktowego**, więc tekst jest bez adresu (do uzupełnienia);
  - po sukcesie `forgetDeletedAccount()` robi wylogowanie tylko lokalne (z limitem 8 s), a potem zawsze kasuje
    zapisaną sesję i cache (test: działa także wtedy, gdy wylogowanie rzuci błędem).
- **Button:** nowe warianty `danger` (wypełniony) i `dangerText`, tylko dla nieodwracalnych akcji.
- **Testy:** `account.test.tsx` (11), test `forgetDeletedAccount` w `auth.test.ts`, a mock Supabase ma `storage`.
  Na prawdziwym koncie lokalnym przez aplikację nie sprawdzałem; logikę sprawdza pgTAP.

### Zadanie 8 – dokumentacja

- `docs/PLAN.md`: etap 7 odhaczony (z adnotacją, że przejście na dwóch telefonach czeka), dopisany ekran partnera;
  w etapie 9 uwaga o statystykach po usunięciu konta, w etapie 10 zgody i adres kontaktowy.
- `docs/CLOUD_DEV.md`: sekcja 11 (seedy `reward_test` i `ranking_test` w chmurze, test odbioru na dwóch telefonach,
  co nie działa bez poczty); ścieżka do kodu QR do testów poprawiona na Ustawienia.
- `CLAUDE.md`: komenda `ranking_test.sql`, nowe ścieżki menu dev, zasada o preferencjach i usuwaniu konta.

### Zadanie 9 – przegląd jakości

**Bezpieczeństwo (sprawdzone zapytaniami do lokalnej bazy):**
- `anon` nie ma EXECUTE na żadnej funkcji `public` ani grantów do żadnej tabeli `public`.
- Każda funkcja SECURITY DEFINER w `public` i `private` ma `search_path=''`.
- Wszystkie tabele `public` mają włączony RLS.
- Nowe funkcje (`my_rewards`, `my_redemption`, `redeem_reward_cancel`, `export_my_data`, `delete_my_account`) są
  tylko dla `authenticated`.
- Kolumny `rewards.rejection_reason/reviewed_by/created_by` są zamknięte (0005, test).
- Próby na cudzych danych mają testy pgTAP: cudzy kod w `my_redemption` jest niewidoczny, `cancel` cudzego daje
  `not_found`, partner innej kawiarni dostaje `invalid_code`, student `not_allowed`; eksport nie zawiera innych osób,
  a usunięcie konta nie rusza innego studenta.
- `authenticated` może wywołać kilka pomocniczych funkcji z `private` (`has_role`, `is_org_member`…). Wszystkie
  sprawdzają tylko `auth.uid()`, więc nie ma przecieku.

**Ekrany etapu 7:**

| Ekran | Stany | Offline | Czytnik | 130% / mały ekran |
| --- | --- | --- | --- | --- |
| Szczegóły nagrody | ład., brak, błąd, dane | przycisk wyłączony + zdanie | etykiety przycisków, błąd jako live region | jedna kolumna |
| Kod odbioru | przygotowanie, kod, sprawdzanie, odebrane, wygasł, błąd startu | błąd „wymaga internetu”, notka przy pollingu | kod cyfra po cyfrze, bez ogłaszania sekund | QR maleje do szerokości ekranu |
| Partner | ład., nie-partner, błąd, formularz, sukces | komunikat, RPC nie idzie | pole z etykietą, sukces ogłaszany | — |
| Ranking | ład., pusty, błąd, dane + notka o mojej uczelni | dane z cache (`leaderboard` jest zapisywany) | wiersz = jedno zdanie | nazwy do 2 linii |
| Profil uczelni | ład., brak uczelni, błąd, dane, „poza rankingiem” | cache | nagłówki sekcji | — |
| Ustawienia | sekcja uczelni ma osobne ład./błąd | język i wygląd działają offline | chipy jako przyciski z `selected` | **poprawione** (niżej) |
| Usunięcie konta | potwierdzenie, ładowanie, błąd | przycisk wyłączony + zdanie | — | przewijany |

Oba motywy są tylko z tokenów (QR zawsze `qrDark`/`qrLight`, czerwony przycisk `danger`/`onAccent`). Na telefonie nie
oglądałem.

**Poprawione w przeglądzie (z testami):**
1. **Brakujące stany rankingu z ustaleń** (`MyRankingNote`): przy uczelni poniżej progu ekran mówi „{{uczelnia}}
   pojawi się w rankingu, gdy … co najmniej 5 aktywnych studentów” (bez liczby). Przy niepotwierdzonym e-mailu jest
   link „Potwierdź e-mail studencki”, a bez uczelni link „Wybierz uczelnię”. 4 testy ekranu i test logiki.
2. **Ustawienia przy 130%:** trzy opcje w `SegmentedControl` („Jak w telefonie / Polski / English”) nie mieściły się
   na 320 pt i były ucinane do 1 linii. Zamienione na chipy w zawijanym rzędzie (`PreferenceRow`).
3. **Martwy kod:** usunięta nieużywana `UniversityNotFoundError`, a `MOCK_MY_UNIVERSITY` nie jest już eksportowany.
4. **Rozmiar na sztywno:** QR 240 trafił do tokenu `sizes.rewardQr`.

**i18n:** PL i EN mają identyczny zestaw kluczy. Wszystkie klucze z etapu 7 są używane (skrypt: literalne
`t('…')` oraz prefiksy dynamiczne). Spoza etapu nieużywany jest tylko `profile.title`, a `validation.*` czyta pakiet
walidacji.

**Mocki i zmiana konta:**
- mocki są tylko za `usesMockData()`: nagrody, kod, ranking, uczelnia, a w trybie mock `fetchIsPartner` zwraca false;
- testy zalogowanego (Główna, Profil) sprawdzają, że zmyślone uczelnie i nagrody się nie pojawiają;
- kod odbioru znika z pamięci po zamknięciu modala;
- klucze `partner`, `rewards`, `leaderboard` czyści `clearUserData()` przy wylogowaniu i usunięciu konta;
- po wylogowaniu zostają tylko język i wygląd (ustawienia telefonu, świadomie).

### Zadanie 10 – plany etapów 8 i 9

`docs/etap-8-plan.md` i `docs/etap-9-plan.md` mają tę samą budowę: co jest, czego brakuje, problemy w bazie, ekrany,
zadania w kolejności i pytania z rekomendacją. Kodu w nich nie ma.

## Decyzje do potwierdzenia

1. **Ekran nie gaśnie przy otwartym kodzie – pominięte.** Rekomendacja: `pnpm --filter mobile exec expo install
   expo-keep-awake` (jest w Expo Go, część SDK), potem `useKeepAwake()` w `RedeemScreen`. Wymaga Twojej zgody
   na zależność.
2. **Modal kodu to `fullScreenModal`** (nie arkusz iOS): przypadkowy gest nie zamyka kodu przy kasie.
3. **Kod anulowany po stronie serwera** (np. drugi telefon na tym samym koncie) pokazuje się jak „Kod wygasł”
   z „Wygeneruj nowy”. Osobny tekst uznałem za zbędny.
5. **Ekran partnera bez skanera QR** – tylko 6 cyfr (skaner wymagałby drugiego trybu `ScannerView`; panel z etapu 9 i tak go dostanie).
6. **Wejście partnera w profilu**, nie w ustawieniach: w zadaniu 6 zostaje w profilu, bo barista używa go codziennie.
7. **Profil uczelni bez nowego RPC** – liczby tylko z rankingu (próg 5). Gdyby kiedyś trzeba było pokazać uczelnię poniżej progu z czymkolwiek liczbowym, trzeba dodać RPC.
8. **Seed rankingu dodaje 4. uczelnię `up`** (Uniwersytet Przyrodniczy) – będzie widoczna na liście wyboru uczelni w onboardingu dev, dopóki nie uruchomisz `-v remove=1`.
9. **Język i motyw są ustawieniem telefonu, nie konta** (zostają po wylogowaniu, nie przechodzą na inny telefon). Do konta idzie tylko `profiles.locale` dla e-maili.
10. **Wylogowanie w ustawieniach jako przycisk z obrysem** (jedyny wypełniony przycisk na ekranie zostaje wolny; w zadaniu 7 „Usuń konto” będzie tekstowe w kolorze danger).
11. **Członek organizacji bez roli też nie usunie konta sam** (bezpieczniej: jego wiersze mogą być powiązane z treściami organizacji).
12. **Eksport jako tekst JSON w arkuszu „Udostępnij”**, nie plik (`expo-file-system`/`expo-sharing` to nowe zależności). Przy dużej historii tekst jest długi, ale kompletny.
13. **Adres kontaktowy:** brak w repo, więc „Skontaktuj się z nami” bez adresu. Do uzupełnienia, gdy będzie adres (także w polityce prywatności, etap 10).
4. **Timeout żądań 20 s, wylogowanie po 8 s** (zadanie 0). Upload zdjęć w przyszłości może potrzebować dłuższego
   limitu: wtedy osobny `fetch` dla Storage.

## Problemy spoza etapu 7

| Priorytet | Problem | Propozycja |
| --- | --- | --- |
| Wysoki | Brak dostawcy poczty w chmurze: e-mail studencki nie działa w culturequest-dev, a kody Auth idą tylko do członków zespołu | Resend albo inny SMTP i `MAIL_*` w sekretach funkcji (zaległe z etapu 3) |
| Średni | Ranking przypisuje XP według **obecnej** uczelni (`university_ranking` łączy z bieżącym członkostwem): po zmianie uczelni cały miesiąc „przechodzi” razem ze studentem | Zapis `university_id` w `xp_transactions` przy `private.award` (etap 8/9) |
| Średni | Usunięcie konta zmniejsza historyczne statystyki partnerów i instytucji (check-iny, odbiory) | Liczniki zbiorcze w chwili zdarzenia, razem ze statystykami z etapu 9 |
| Średni | Typy tras (`.expo/types/router.d.ts`) odświeżają się tylko przy `expo start`: po dodaniu trasy `pnpm typecheck` zgłasza błąd, dopóki Metro nie ruszy (ja uruchamiałem `expo start --offline` na chwilę) | Skrypt `typecheck` poprzedzony generacją typów albo zapis w CLAUDE.md |
| Średni | Kolumny `events/quests.rejection_reason`, `reviewed_by`, `created_by` czyta każdy zalogowany (0005 zamknęła je tylko w `rewards`); `created_by` ujawnia uuid pracownika | Grant kolumnowy + RPC panelu – zadanie 1 w `docs/etap-9-plan.md` |
| Niski | Nieużywany klucz `profile.title` | Usunąć przy pracy nad tłumaczeniami (etap 8) |
| Niski | Ekran kodu nie blokuje wygaszania ekranu (brak `expo-keep-awake` w zależnościach) | Decyzja 1 |

## Podsumowanie końcowe

### Gotowe / niegotowe
- **Gotowe (kod + testy automatyczne):** zadania 0, 3–10.
- **Niegotowe:** żadne z tych zadań nie było oglądane na telefonie. Brakuje blokady wygaszania ekranu przy kodzie
  (decyzja 1) i skanera QR u partnera (decyzja 5).

### Testowanie na telefonie (Expo Go, lokalna baza, w tej kolejności)

Przygotowanie (laptop):
```
supabase db reset
docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/reward_test.sql
docker exec -i supabase_db_culturequest psql -U postgres -d postgres < supabase/seeds/ranking_test.sql
pnpm --filter mobile start --clear
```
Krótszy kod (15 s) do testu wygaśnięcia i przywrócenie 5 minut:
```
echo "create or replace function private.redemption_hold() returns interval language sql immutable set search_path = '' as \$\$ select interval '15 seconds' \$\$;" | docker exec -i supabase_db_culturequest psql -U postgres -d postgres
echo "create or replace function private.redemption_hold() returns interval language sql immutable set search_path = '' as \$\$ select interval '5 minutes' \$\$;" | docker exec -i supabase_db_culturequest psql -U postgres -d postgres
```

1. **Zadanie 0:** zaloguj `student@culturequest.test` (hasło `culturequest-dev`). Nie może być ciemnego ekranu: albo
   aplikacja, albo „Wczytujemy Twoje konto” z „Spróbuj ponownie” i „Wyloguj się”. Wariant: wyłącz Wi-Fi tuż po
   „Zaloguj”.
2. **Ustawienia (Profil → ikona ustawień):** przełącz na „Ciemny” i „English”, wyloguj się, zamknij aplikację
   i otwórz ją ponownie. Ekran logowania ma być ciemny i po angielsku, bez mignięcia jasnego. Wróć do „Jak w telefonie”.
3. **Ranking:** Główna → „Uczelnie w tym miesiącu” (KUL, UMCS – Twoja, Politechnika) → „Pełny ranking” → „Cały rok”
   → stuknij UMCS. Profil uczelni pokazuje miejsce, średnią i liczbę aktywnych.
4. **Nagrody:** Profil → Nagrody → „Kawa filtrowana” → „Odbierz” stuknięte dwa razy szybko. Ma się otworzyć jeden kod.
   Sprawdź QR i 6 cyfr w obu motywach, odliczanie, VoiceOver (kod cyfra po cyfrze). Zamknij X: w szczegółach jest
   „Masz aktywny kod” i „Pokaż kod”, który wraca do tego samego kodu.
5. **Partner (drugi telefon albo ten sam po wylogowaniu):** `partner@culturequest.test` → Profil → „Potwierdzanie
   odbiorów” → wpisz 6 cyfr. Ma pokazać „Odbiór potwierdzony” i nazwę nagrody. Na telefonie studenta w ciągu ~3 s
   powinno być „Odebrane ✓”, a żetony mają spaść o 20. Na partnerze sprawdź też zły kod, ten sam kod drugi raz
   i tryb samolotowy.
6. **Wygaśnięcie:** ustaw kod na 15 s (polecenie wyżej) → „Ciasto dnia” → „Odbierz” → poczekaj. Ma się pokazać
   „Kod wygasł”, a „Wygeneruj nowy” dopiero po stuknięciu. W szczegółach „Masz aktywny kod” znika sam.
   Przywróć 5 minut.
7. **Anulowanie i offline:** „Lemoniada” → „Odbierz” → „Anuluj kod” (żetony wracają). Potem tryb samolotowy
   → „Odbierz”: przycisk wyłączony i zdanie o internecie. Przy otwartym kodzie: po ~9 s „Brak połączenia. Kod
   nadal działa…”.
8. **Skaner check-inu:** zeskanuj QR nagrody. Ma się pokazać „To kod odbioru nagrody…”.
9. **Limit prób:** 11 razy „Odbierz” i anuluj w minutę. Ma się pokazać komunikat „Za dużo prób…”.
10. **Eksport:** Ustawienia → „Pobierz moje dane”. Otwiera się arkusz udostępniania z JSON-em (bez 6-cyfrowych kodów).
11. **Usunięcie konta (na nowym koncie, nie na student@):** załóż konto (kod w Mailpit, `open http://127.0.0.1:54324`)
    → Ustawienia → „Usuń konto” → „Usuń konto na zawsze”. Aplikacja ma wrócić do powitania. Przy
    `partner@` ma się pokazać „…usuwamy ręcznie. Skontaktuj się z nami.”.
12. **130% tekstu i mały ekran:** Ustawienia (chipy się zawijają), ranking, kod odbioru.

Na koniec opcjonalnie posprzątaj dane testowe rankingu: `… psql … -v remove=1 < supabase/seeds/ranking_test.sql`.

### Testy automatyczne (ostatnie uruchomienie)
- `pnpm lint`: 0 błędów i ostrzeżeń. `pnpm typecheck`: 0 błędów. `pnpm format:check`: OK.
- `pnpm test`: mobile **552**, i18n **10**, validation **11**, wszystkie zielone.
- `supabase test db`: **14 plików, 393 asercje, PASS**.

### Proponowane commity (gałąź `feat/etap-7`, w tej kolejności)

Pliki wspólne (`app/_layout.tsx`, `packages/i18n/*.json`, `test/supabaseMock.ts`) idą w całości do commita 1. Wcześniej
dodane trasy albo klucze nie psują typów ani testów.

1. `fix(auth): show a gate screen instead of a blank screen after sign-in, time out requests and never hang on sign-out`
   – `lib/fetchWithTimeout.ts`, `lib/fetchWithTimeout.test.ts`, `lib/supabase.ts`, `features/auth/**`,
   `app/_layout.tsx`, `test/supabaseMock.ts`, `packages/i18n/src/locales/pl.json`, `en.json`
2. `feat(rewards): add the reward code screen with server-time countdown and polling, and a partner confirmation screen`
   – `features/rewards/**`, `app/reward/redeem/`, `features/check-in/components/ScannerView.tsx`,
   `features/check-in/CheckInScreen.test.tsx`, `features/partner/**`, `app/partner/`, `theme/tokens.ts`
3. `feat(leaderboard): show the real university ranking, a full ranking screen and university profiles, add ranking_test seed`
   – `features/leaderboard/**`, `features/home/HomeScreen.tsx`, `features/home/components/RankingSection.tsx`,
   `features/home/HomeScreen.signedIn.test.tsx`, `app/leaderboard.tsx`, `app/university/`,
   `supabase/seeds/ranking_test.sql`, `supabase/tests/07_ranking_profile.sql`
4. `feat(settings): add settings with language, theme, university, data export and account deletion (migration 0006)`
   – `features/settings/**`, `app/settings/**`, `lib/preferences.ts`, `lib/preferences.test.ts`,
   `features/dev/components/ThemeSwitcher.tsx`, `features/university/hooks.ts`, `features/profile/ProfileScreen.tsx`,
   `features/profile/ProfileScreen.signedIn.test.tsx`, `ui/Button.tsx`, `supabase/migrations/0006_account.sql`,
   `supabase/tests/14_account.sql`, `packages/db-types/src/database.ts`
5. `docs: record stage 7, cloud test steps and plans for stages 8 and 9`
   – `CLAUDE.md`, `docs/PLAN.md`, `docs/CLOUD_DEV.md`, `docs/etap-7-raport.md`, `docs/etap-8-plan.md`, `docs/etap-9-plan.md`
