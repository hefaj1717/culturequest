# Jak zacząć z Claude Code

## Krótko

- **Czy Claude Code sam stworzy repozytorium?** Tak. Lokalnie robi `git init` i całą strukturę.
  Repozytorium na GitHubie też założy (`gh repo create`), jeśli masz zainstalowane i zalogowane `gh`.
  Jeśli nie, załóż puste repo na github.com i podaj mu link.
- **Czy zacznie sam?** Nie. Uruchamiasz `claude` w folderze projektu i wklejasz prompt. Potem
  pracujesz etapami: jeden prompt = jeden etap (albo jego część).
- **Czy musisz pisać `CLAUDE.md`?** Nie, jest gotowy w tej paczce. Claude Code wczytuje go sam
  przy każdym starcie, jeśli leży w głównym folderze projektu.

## Co jest w paczce

| Plik | Po co |
| --- | --- |
| `CLAUDE.md` | Zasady obowiązujące zawsze: stack, struktura, design, kolory, fonty, bezpieczeństwo, sposób pracy |
| `docs/PLAN.md` | Cały plan: ocena, specyfikacja ekranów, etapy z listami zadań |
| `START.md` | Ten plik: instrukcja i prompty |

## Przygotowanie komputera (raz)

1. Node.js 20 lub nowszy, `pnpm` (`npm i -g pnpm`), `git`.
2. GitHub CLI: `gh`, potem `gh auth login`.
3. Docker Desktop (potrzebny do lokalnego Supabase w etapie 2).
4. Supabase CLI (`brew install supabase/tap/supabase` na macOS, inne systemy: dokumentacja Supabase).
5. Konto Expo i `npm i -g eas-cli`, potem `eas login`.
6. Na telefonie: aplikacja Expo Go (na start), później build deweloperski z EAS.
7. Claude Code według instrukcji na docs.claude.com.

## Start

```bash
mkdir culturequest && cd culturequest
# skopiuj tu CLAUDE.md, START.md i folder docs/ z paczki
claude
```

Następnie wklej **Prompt 1**.

## Zasady pracy z Claude Code

- Przed dużym zadaniem włącz tryb planowania (Shift+Tab). Najpierw zobaczysz plan, akceptujesz, potem pisze kod.
- Po każdym etapie: sprawdź na telefonie, zrób commit, potem `/clear` i nowy prompt. Czysty kontekst = mniej błędów.
- Jeśli coś wygląda „jak z AI”, pokaż mu screenshot (przeciągnij do terminala) i napisz, co nie gra.
  Możesz użyć Promptu „Przegląd designu” poniżej.
- Nie zgadzaj się na skróty typu „na razie wpiszę kolor na sztywno”. `CLAUDE.md` tego zabrania.

---

## Prompt 1 – repozytorium i fundament (Etap 1)

```
Zaczynamy budowę CultureQuest od zera. Przeczytaj CLAUDE.md i docs/PLAN.md (całość,
szczególnie: "Decyzje strategiczne", "Kierunek wizualny", "Architektura aplikacji i struktura kodu",
"Etap 1").

Zadanie: zrealizuj Etap 1 – fundament techniczny.

1. git init, .gitignore (node, expo, .env, supabase/.temp), README z krótkim opisem.
2. Monorepo pnpm: apps/mobile (Expo, najnowsze stabilne SDK, Expo Router, TypeScript strict),
   packages/i18n, packages/validation, packages/db-types (na razie puste z package.json),
   folder supabase/ (na razie tylko supabase init).
3. ESLint + Prettier dla całego monorepo. Dodaj regułę blokującą kolory hex i liczby
   fontSize poza apps/mobile/src/theme/.
4. apps/mobile/src/theme/: tokens.ts dokładnie według tabel z CLAUDE.md (jasny i ciemny motyw,
   typografia, odstępy, promienie), fonts.ts (Newsreader 500, Figtree 400/500/600),
   useTheme.ts reagujący na motyw systemu.
5. apps/mobile/src/ui/: Text (warianty z tabeli typografii), Button (primary, accent, outline,
   text; stany disabled i loading), Card, Chip, ListItem, Screen (safe area, margines 20,
   poprawny kolor paska statusu w obu motywach), Image (expo-image z placeholderem planszy),
   EmptyState, ErrorState, Skeleton, Sheet.
6. Trasa /dev/ui pokazująca wszystkie komponenty w obu motywach (dostępna tylko w dev).
7. Nawigacja: 4 zakładki (Główna, Odkrywaj, Questy, Profil) z pustymi ekranami, ikony Phosphor regular.
8. i18next + expo-localization: PL domyślny, EN; wszystkie dotychczasowe teksty przez t().
9. TanStack Query z persystencją cache, szkielet Sentry (DSN z .env, wyłączony bez DSN).
10. GitHub Actions: lint, typecheck, testy jednostkowe, skan sekretów (gitleaks).
11. eas.json z profilami development, preview, production.
12. Skrypty w głównym package.json: lint, typecheck, test, security:secrets.

Najpierw pokaż mi plan (lista plików i kolejność), poczekaj na akceptację.
Po skończeniu: uruchom lint, typecheck i testy, napraw błędy. Odhacz zrobione punkty Etapu 1
w docs/PLAN.md. Zrób commit.

Na koniec zapytaj, czy założyć prywatne repozytorium na GitHubie przez `gh repo create culturequest
--private --source=. --push`. Nie rób tego bez mojej zgody.
```

## Prompt 2 – próbne ekrany do oceny wyglądu (Etap 0 w kodzie)

Zanim podepniemy bazę, sprawdzamy styl na trzech ekranach z danymi testowymi.

```
Przeczytaj w docs/PLAN.md sekcje "Kierunek wizualny" i "Ekrany" (punkty 2, 3 i 7).

Zbuduj ekrany Główna, Odkrywaj (widok listy) i Profil na danych testowych zapisanych
w apps/mobile/src/features/*/mock.ts (6–8 wydarzeń w Lublinie z realnymi nazwami miejsc:
Centrum Spotkań Kultur, Teatr NN, Zamek Lubelski, Galeria Labirynt, Chatka Żaka,
Klub Studencki Graffiti; 1 quest w trakcie; profil z 1240 XP, poziom 3, 35 żetonów, 6 pieczątek).
Mocki mają ten sam kształt co przyszłe typy z bazy, żeby potem podmienić tylko źródło danych.

Trzymaj się dokładnie specyfikacji ekranów i 10 zasad designu z CLAUDE.md. Używaj wyłącznie
komponentów z ui/. Zdjęcia: dla każdego miejsca planszy w surfaceAlt z nazwą (prawdziwe
zdjęcia dodam później do assets/places/).

Po skończeniu przejdź po każdym ekranie przez listę 1–9 z CLAUDE.md i napisz mi przy każdym
punkcie, czy jest spełniony. Potem powiedz, jak otworzyć te ekrany na telefonie.
```

Po tym kroku zrób screeny i porównaj ze starą wersją. Jeśli coś nie pasuje, popraw to teraz.
Teraz jest najtaniej.

## Prompt 3 – backend od czysta (Etap 2)

```
Zrealizuj Etap 2 z docs/PLAN.md. Przeczytaj też sekcję "Backend i bezpieczeństwo" i reguły
bezpieczeństwa w CLAUDE.md.

1. Sklonuj starą wersję jako materiał referencyjny OBOK projektu, nie do niego:
   git clone --depth 1 https://github.com/hefaj1717/culture-connect ../culture-connect-legacy
2. Przeczytaj wszystkie 61 migracji w ../culture-connect-legacy/supabase/migrations
   w kolejności i wypisz mi: tabele, funkcje, polityki RLS i triggery w stanie KOŃCOWYM
   (po wszystkich poprawkach). Zaznacz, czego nie przenosimy (np. mapa cieplna, stare RPC
   oznaczone jako legacy/retired) i co zmieniamy (QC -> tokens, rotujący QR, odbiór nagrody
   z blokadą). Poczekaj na moją akceptację tej listy.
3. Po akceptacji: supabase/migrations/0001_baseline.sql z czystym schematem. Każda funkcja
   SECURITY DEFINER według reguł z CLAUDE.md.
4. Nowe funkcje: check_in(event_id, qr_payload, lat, lng, accuracy) z rotującym QR (HMAC,
   okna 30 s), redeem_reward_start(reward_id) i redeem_reward_confirm(code) dla partnera.
5. Edge Function places-search (wymaga zalogowania, limit zapytań, klucz z sekretów).
6. Testy pgTAP w supabase/tests/: każda tabela x każda rola, check-in (za daleko, za wcześnie,
   drugi raz, stary kod, 11 prób w minutę), nagroda (za mało żetonów, dwa odbiory naraz,
   wygaśnięcie blokady), próba nadania sobie XP przez zwykłego użytkownika.
7. seed.sql według PLAN.md (realne miejsca w Lublinie, polskie znaki).
8. Wygeneruj typy do packages/db-types.

Kryterium: `supabase db reset` i `supabase test db` przechodzą bez błędów.
Odhacz punkty w docs/PLAN.md, commit.
```

## Prompt dla kolejnych etapów (3–10)

Podmień numer etapu:

```
Zrealizuj Etap [N] z docs/PLAN.md. Przeczytaj najpierw ten etap, odpowiednie ekrany
w sekcji "Ekrany" i zasady w CLAUDE.md. Pokaż plan i poczekaj na akceptację.
Po implementacji: lint, typecheck, testy (w tym `supabase test db`, jeśli ruszałeś bazę),
sprawdź "Definicję gotowe" z CLAUDE.md punkt po punkcie, odhacz zadania w PLAN.md, commit.
Na koniec napisz, jak sprawdzić kryterium odbioru etapu na telefonie.
```

Uwaga do Etapu 9 (panel webowy): to duży etap. Lepiej podzielić go na trzy prompty:
organizator, partner, admin.

## Prompt – przegląd designu (gdy coś „wygląda jak AI”)

```
Zrób przegląd ekranu [nazwa / ścieżka pliku]. [Opcjonalnie: załączam screenshot.]
Sprawdź go z 10 zasadami designu z CLAUDE.md i specyfikacją z docs/PLAN.md -> "Ekrany".
Wypisz każde odstępstwo: zbędne ikony, karty w kartach, więcej niż jeden akcent, wersaliki,
serif w liczbach, więcej niż jeden wypełniony przycisk, teksty wpisane na sztywno, kolory spoza
tokenów, sztuczne teksty marketingowe. Potem je popraw.
```

## Prompt – przegląd bezpieczeństwa (przed betą)

```
Zrób przegląd bezpieczeństwa całego projektu według tabeli "Lista zabezpieczeń"
z docs/PLAN.md i reguł z CLAUDE.md. Dla każdego punktu: spełniony / niespełniony + plik
i linia jako dowód. Sprawdź w szczególności: każdą funkcję SECURITY DEFINER, każdą politykę RLS
(czy ma test), czy w paczce aplikacji nie ma żadnego klucza poza URL i anon key Supabase,
polityki Storage, listę redirect URL w supabase/config.toml. Napraw to, co niespełnione,
a to, czego nie da się naprawić w kodzie (np. ustawienia w panelu Supabase), wypisz mi jako listę.
```
