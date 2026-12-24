# CultureQuest 2.0 — plan przebudowy

Dec 7, 2026 · @Mario

## Ocena obecnej wersji

Pomysł i backend są mocne, a frontend trzeba zbudować od nowa. Obecna wersja ma dobrze przemyślane zabezpieczenia w bazie, ale interfejs i struktura kodu wyglądają na składane z doklejanych poprawek. Ocena opiera się na 6 screenach, dwóch PDF-ach z planem biznesowym i repozytorium `hefaj1717/culture-connect`.

### Co jest dobre i warto zachować

- **Paleta kolorów.** Krem, grafit, szaroniebieski, bordo i morski to spójny i ciepły zestaw. Zostaje, tylko z lepiej przypisanymi rolami.
- **Stack.** Expo + React Native + Supabase to dobry wybór dla jednej osoby. Nie ma powodu go zmieniać.
- **Logika po stronie serwera.** XP przyznaje baza, a nie aplikacja. Funkcja `award_user_xp` działa tylko dla admina, check-in sprawdza odległość 100 m na serwerze, kody QR wygasają, RLS jest włączony. To rzadko spotykany poziom staranności w projekcie robionym z AI.
- **Model produktu.** Wydarzenia, questy, XP, nagrody partnerów, paszport i ranking uczelni dokładnie odpowiadają planowi biznesowemu (B2B2C, Lublin 2028).

### Dlaczego wygląda na „zrobione przez AI”

| Objaw | Gdzie widać | Dlaczego razi |
| --- | --- | --- |
| Playfair Display w rozmiarze 40–56 px na każdym nagłówku | „Your city. Your adventure.”, „Test Admin”, „University leaderboard” | To najczęstsza para fontów w szablonach AI (Playfair + Inter). Krzyczy na każdym ekranie, więc nic się nie wyróżnia. |
| Etykiety WIELKIMI LITERAMI z rozstrzeleniem nad każdą sekcją | HAPPENING NOW, CITY ACTIVITY, CAMPUS RANKING, TOTAL XP | Wzorzec z dashboardów. W aplikacji dla studentów brzmi korporacyjnie. |
| Ikona przy każdej liczbie | „34” z ikoną ludzika, „14” z ptaszkiem, „Multilingual” z globusem, kafelki paszportu z ikonami | Liczba bez słowa nic nie mówi, a ikona tego nie naprawia. Robi się szum. |
| Karta w karcie w karcie | Profil: XP w karcie wewnątrz karty profilu; ranking: lista kart w karcie z ciemnym nagłówkiem | Za dużo ramek, cieni i zaokrągleń naraz. |
| Bordo w pięciu znaczeniach | „LIVE NOW”, liczba QC, „34 interested”, wynik „0”, przycisk z liczbą wydarzeń | Kolor akcentu przestaje cokolwiek znaczyć. |
| Dwa przyciski CTA jeden pod drugim | Hero: czerwony „4 events…” i szary „Start Exploring” | Czerwona plakietka wygląda jak przycisk, ale nim nie jest. |
| Ogólnikowy marketingowy tekst | „Your city. Your adventure.” | Brzmi jak z generatora. Nic nie mówi o Lublinie. |

### Błędy widoczne na screenach

- Ucięty tekst „34 interested · 0 g…” pod mapą.
- Ten sam stockowy obraz koncertu przy dwóch różnych wydarzeniach.
- Brak polskich znaków: „Maria Curie-Sklodowska” zamiast „Skłodowska”.
- Na ekranie uczelni pasek statusu jest biały na kremowym tle, więc znika.
- Na każdym screenie przy lewej krawędzi widać niebieską kropkę. Prawdopodobnie to nakładka deweloperska, trzeba sprawdzić.
- Ranking pokazuje same zera. Zero w Playfair wygląda jak litera „O”.
- Interfejs jest tylko po angielsku, a pilot rusza w Lublinie.
- Kontrast: szaroniebieski #6B818C na kremie ma 3,9:1. Biały tekst na tym kolorze w przyciskach ma 4,1:1. Oba wyniki są poniżej normy WCAG AA (4,5:1).

### Kod

- Około 20 400 linii w `src`. Pięć plików przekracza 1300 linii: `profile-sections.tsx` (2358), `explore.tsx` (1795), `admin-manage-events-modal.tsx` (1795), `profile.tsx` (1373), `index.tsx` (1310). Takie pliki trudno zmieniać bez psucia czegoś obok.
- Panel admina i organizatora siedzi w aplikacji mobilnej jako kilkanaście modali. Plan biznesowy i tak przewiduje osobny „City Dashboard”.
- 61 migracji bazy, z czego wiele to „fix”, „repair”, „restore” i „harden”. Schemat powstawał łatka po łatce.
- Sesja logowania jest zapisywana w AsyncStorage, czyli bez szyfrowania na telefonie.
- Klucz Google Places jest wbudowany w aplikację (`EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`). Każdy może go wyciągnąć z paczki i używać na Twój rachunek.
- Współrzędne GPS przy check-inie wysyła telefon. Da się je podrobić aplikacją do fałszowania lokalizacji, więc sam GPS nie wystarcza.
- Brak warstwy cache dla danych (np. TanStack Query). Każde wejście na ekran pobiera dane od nowa, stąd wrażenie braku płynności.

## Decyzje strategiczne

Budujemy nową aplikację w nowym repozytorium na tym samym stacku. Ze starej przenosimy logikę bazy danych, a nie kod ekranów. Przepisanie frontendu wyjdzie szybciej niż refaktor pięciu plików po 1300–2400 linii. Backend jest dobry, więc go porządkujemy, a nie wymyślamy od nowa.

### Co przepisujemy, co przenosimy

| Element | Decyzja | Uzasadnienie |
| --- | --- | --- |
| Ekrany i komponenty | Od zera | Nowy design system, mniejsze pliki, czytelna struktura |
| Schemat bazy (61 migracji) | Scalamy w jedną migrację bazową, potem nowe zmiany osobno | Czysty start, ta sama sprawdzona logika RLS i funkcji |
| Funkcje SQL (XP, check-in, nagrody, questy) | Przenosimy, przeglądamy każdą, dopisujemy testy | Działają, ale nikt ich nie testował w całości |
| Panel admina i organizatora | Wyprowadzamy z aplikacji mobilnej do osobnego panelu webowego | Aplikacja studenta robi się lżejsza; zgodne z „City Dashboard” z planu biznesowego |
| Dane testowe (seed) | Piszemy od nowa: realne miejsca w Lublinie, różne zdjęcia | Screeny do pitchu muszą wyglądać wiarygodnie |

### Stack

| Warstwa | Wybór | Po co |
| --- | --- | --- |
| Aplikacja | Expo (aktualne SDK), React Native, TypeScript w trybie strict | Jak teraz |
| Nawigacja | Expo Router | Jak teraz, ale wszystko jako ekrany, nie modale |
| Style | Własne tokeny + StyleSheet albo NativeWind z jednym plikiem tokenów | Jedno źródło kolorów, odstępów i fontów |
| Dane z serwera | TanStack Query | Cache, odświeżanie w tle, natychmiastowe przejścia między ekranami |
| Stan lokalny | Zustand (tylko filtry, preferencje) | Mały i prosty |
| Listy | FlashList | Płynne przewijanie długich list |
| Obrazy | expo-image + blurhash + transformacje Supabase Storage | Szybkie ładowanie, rozmyty podgląd zamiast pustego pola |
| Animacje | Reanimated + expo-haptics | Płynne przejścia, lekkie wibracje przy check-inie |
| Formularze | react-hook-form + zod | Te same reguły walidacji w aplikacji i w panelu |
| Języki | i18next + expo-localization, PL i EN | Pilot w Lublinie, studenci z zagranicy |
| Backend | Supabase: Auth, Postgres z RLS, Edge Functions, Storage, Realtime | Jak teraz |
| Panel webowy | Next.js + Supabase, wdrożony na Vercel | Organizatorzy pracują przy komputerze |
| Błędy i monitoring | Sentry | Widać awarie u prawdziwych użytkowników |
| Budowanie i wydania | EAS Build, EAS Update | TestFlight, Google Play, szybkie poprawki bez recenzji sklepu |

### Zakres pierwszej wersji (MVP)

Wchodzi: logowanie, wybór uczelni, lista i mapa wydarzeń, szczegóły wydarzenia, check-in kodem QR, questy wieloetapowe, XP i poziomy, paszport, nagrody partnerów z odbiorem, ranking uczelni, powiadomienia, PL/EN, tryb ciemny.

Nie wchodzi: NFT, gildie i „raid questy”, przewidywanie tłumu przez AI, integracja z komunikacją miejską, rekomendacje AI. To fazy 2027+ z planu biznesowego.

### Decyzje podjęte przed startem (można zmienić w CLAUDE.md)

- [x] XP liczy poziom i ranking, „żetony” wydaje się na nagrody (pokazywane tylko w profilu, przy nagrodach i jako nagroda na ekranie sukcesu check-inu).
- [x] Mapa cieplna z heksagonami nie wchodzi do MVP. Zostaje zwykła mapa wydarzeń z pinezkami.
- [x] Nazwa: CultureQuest.

## Kierunek wizualny

Cel: aplikacja wygląda jak dobrze złożony miejski przewodnik albo program teatru, a nie dashboard. Te same barwy, ale spokojniejsze. Jeden akcent zamiast pięciu. Serif tylko w kilku miejscach. Treść i zdjęcia prowadzą, interfejs schodzi na bok.

### Zasady

1. **Jeden akcent, jedno znaczenie.** Bordo oznacza tylko „teraz/na żywo” i główną akcję na ekranie. Liczby, rangi i nagłówki są w kolorze tekstu.
2. **Bez ramek w ramkach.** Maksymalnie jeden poziom karty. Sekcje oddziela odstęp i cienka linia, nie cień.
3. **Słowa zamiast ikon.** „34 osoby się wybierają” zamiast ikony ludzika z liczbą. Ikony zostają tylko tam, gdzie są przyciskiem: wstecz, szukaj, zamknij, powiadomienia, zakładki na dole.
4. **Nagłówki sekcji normalnym tekstem.** „Teraz w mieście” zamiast „HAPPENING NOW”. Bez wersalików z rozstrzeleniem.
5. **Zdjęcia są bohaterem.** Każde wydarzenie ma własne zdjęcie. Brak zdjęcia oznacza kolorową planszę z nazwą miejsca, nigdy powtórzony stock.
6. **Jedna główna akcja na ekran.** Jeden wypełniony przycisk. Reszta to tekst lub obrys.
7. **Liczby fontem bezszeryfowym z cyframi tabelarycznymi.** XP, godziny i rankingi się nie rozjeżdżają, a zero nie wygląda jak „O”.
8. **Polski tekst pisany jak przez człowieka.** Krótko, konkretnie, o Lublinie. Np. „Dziś wieczorem w Lublinie: 4 wydarzenia” zamiast „Your city. Your adventure.”

### Kolory

Barwy zostają, zmieniają się odcienie. Szaroniebieski i morski są przyciemnione, żeby tekst i przyciski spełniały kontrast WCAG AA (min. 4,5:1). Kontrast policzony względem tła.

| Rola | Jasny motyw | Kontrast | Ciemny motyw | Kontrast | Zamiast |
| --- | --- | --- | --- | --- | --- |
| Tło | #FAF6F0 | — | #17171C | — | #FFF8F0 / #1E1E24 |
| Karta | #FFFFFF | — | #212127 | — | #EFF3F3, #F5EEE6 |
| Linia podziału | #E8E0D5 | — | #2E2E36 | — | cienie |
| Tekst główny | #1E1E24 | 15,4:1 | #F4EEE6 | 15,5:1 | bez zmian |
| Tekst drugorzędny | #5B6670 | 5,5:1 | #A9B4BA | 8,4:1 | #6B818C (3,9:1) |
| Podstawowy (przyciski, linki) | #4F6874, biały tekst 5,9:1 | 5,5:1 | #9DB4BF, ciemny tekst 8,3:1 | 8,3:1 | #6B818C |
| Akcent: na żywo, główna akcja | #A63446, biały tekst 6,6:1 | 6,2:1 | #D46A79, ciemny tekst 5,2:1 | 5,2:1 (na karcie 4,7:1) | bez zmian |
| Sukces: zaliczone, odebrane | #2F7373 | 5,1:1 | #6FB8B5 | 7,8:1 | #3E8989 (3,9:1) |
| Złoto (1. miejsce) | #8A6A2B | 4,7:1 | #E4C36D | — | #B8872E |
| Brąz (3. miejsce) | #8C5A3A | 5,4:1 | #D4A47D | — | #A76E45 |

Pomocniczy szary #7A838C ma tylko 3,6:1. Wolno go użyć wyłącznie do placeholderów i nieaktywnych elementów, nigdy do treści.

### Typografia

Propozycja: **Newsreader** do tytułów ekranów i nazw wydarzeń na dużych kartach oraz **Figtree** do całej reszty. Newsreader to spokojny, książkowy serif z wariantami optycznymi. Przy wadze 500 wygląda redakcyjnie, a nie jak plakat. Figtree jest cieplejszy i bardziej okrągły niż Inter, więc nie kojarzy się z szablonem. Oba są darmowe w Google Fonts i mają pełne polskie znaki. Alternatywa do przetestowania: Source Serif 4 + Instrument Sans.

| Styl | Font | Rozmiar / interlinia | Waga | Gdzie |
| --- | --- | --- | --- | --- |
| Tytuł ekranu | Newsreader | 32 / 38 | 500 | „Odkrywaj”, „Twój paszport” |
| Tytuł dużej karty | Newsreader | 24 / 30 | 500 | Wydarzenie na głównej, nagłówek szczegółów |
| Nagłówek sekcji | Figtree | 20 / 26 | 600 | „Teraz w mieście” |
| Tytuł na liście | Figtree | 17 / 22 | 600 | Nazwa wydarzenia w liście |
| Tekst | Figtree | 16 / 24 | 400 | Opisy |
| Tekst pomocniczy | Figtree | 14 / 20 | 400 | Miejsce, godzina |
| Etykieta / przycisk | Figtree | 15 / 20 | 600 | Przyciski, filtry |
| Drobny | Figtree | 12 / 16 | 500 | Podpisy pod zakładkami, plakietki |
| Duża liczba | Figtree, cyfry tabelaryczne | 40 / 44 | 600 | XP na profilu |

Zasady: serif nigdy poniżej 20 px i nigdy w liczbach. Maksymalnie dwie wagi na ekranie oprócz przycisków. Obsługa systemowego powiększenia tekstu do 130% bez łamania układu.

### Odstępy, kształty, ruch

- Siatka 4 pt. Używane odstępy: 4, 8, 12, 16, 20, 24, 32, 48. Margines ekranu 20.
- Zaokrąglenia: karty i zdjęcia 14, przyciski 12, pola tekstowe 12, filtry w pigułce pełne. Nic powyżej 20.
- Bez cieni w jasnym motywie, poza dolnym arkuszem (bottom sheet). Granice: 1 px #E8E0D5.
- Wysokość przycisku 48, minimalne pole dotyku 44×44.
- Ruch: przejścia 200–250 ms, sprężyny bez odbicia. Przy check-inie i odebraniu nagrody krótka wibracja i jedna animacja nagrody. Szanujemy systemowe „ogranicz ruch”.
- Ikony: jeden zestaw (Phosphor w wadze Regular albo Lucide z grubością linii 1,75), rozmiar 22 w zakładkach i 20 w przyciskach.

### Pierwszy krok w designie

Zanim powstanie kod, robimy 3 ekrany w nowym stylu (główna, lista wydarzeń, profil) i porównujemy je ze starymi screenami. Dopiero gdy wygląd jest zatwierdzony, zapisujemy tokeny w kodzie.

## Architektura aplikacji i struktura kodu

System ma trzy części: aplikację mobilną dla studentów, panel webowy dla organizatorów i admina oraz Supabase jako wspólny backend. Aplikacja nigdy nie rozmawia bezpośrednio z zewnętrznymi API (Google Places, push). Robi to przez Edge Functions, żeby klucze zostały na serwerze.

```
[Aplikacja mobilna (Expo)] --\
                              >-- Supabase: Auth | Postgres + RLS (check-in, XP, nagrody, questy) | Edge Functions | Storage + Realtime
[Panel webowy (Next.js)] ---/                                                         |
                                                                       Edge Functions --> Google Places, Expo Push
```

Aplikacja i panel pytają bazę przez polityki RLS. Punkty przyznają wyłącznie funkcje w Postgresie, a klucze do usług zewnętrznych zna tylko Edge Functions. Błędy z obu aplikacji trafiają do Sentry.

### Repozytorium

Jedno repozytorium (monorepo, pnpm workspaces), żeby typy bazy i reguły walidacji były wspólne:

```
culturequest/
  apps/
    mobile/            aplikacja Expo dla studentów
    panel/             Next.js – organizatorzy, partnerzy, admin
  packages/
    db-types/          typy wygenerowane z bazy (supabase gen types)
    validation/        schematy zod wspólne dla aplikacji i panelu
    i18n/              tłumaczenia PL/EN
  supabase/
    migrations/        0001_baseline.sql + kolejne zmiany
    functions/         Edge Functions
    tests/             testy RLS i funkcji (pgTAP)
    seed.sql           realne miejsca w Lublinie
```

### Struktura aplikacji mobilnej

Podział po funkcjach, nie po typach plików. Każda funkcja ma swoje ekrany, komponenty, zapytania i testy w jednym miejscu:

```
apps/mobile/src/
  app/                         trasy Expo Router (cienkie, tylko składają ekran)
    (auth)/sign-in.tsx
    (auth)/onboarding.tsx
    (tabs)/index.tsx           Główna
    (tabs)/discover.tsx        Odkrywaj
    (tabs)/quests.tsx          Questy
    (tabs)/profile.tsx         Profil
    event/[id].tsx
    quest/[id].tsx
    reward/[id].tsx
    university/[id].tsx
    organizer/[id].tsx
    check-in.tsx               skaner QR (modal)
    notifications.tsx
    settings/
  features/
    events/  api.ts  hooks.ts  components/  events.test.ts
    quests/
    check-in/
    rewards/
    passport/
    leaderboard/
    profile/
    auth/
  ui/                          design system: Text, Button, Card, Chip, ListItem,
                               Sheet, Screen, Image, EmptyState, Skeleton
  theme/                       tokens.ts (kolory, fonty, odstępy), useTheme
  lib/                         supabase.ts, queryClient.ts, secureStorage.ts, sentry.ts
```

### Zasady kodu

- Plik ekranu do 250 linii, komponent do 150. Większy oznacza, że trzeba go podzielić.
- Ekrany nie wołają Supabase bezpośrednio. Tylko przez hooki z `features/*/hooks.ts` oparte na TanStack Query.
- Żadnych kolorów, rozmiarów ani fontów wpisanych na sztywno poza `theme/`. Pilnuje tego reguła ESLint.
- Każdy tekst widoczny dla użytkownika idzie przez `t('klucz')`. Brak tekstów wpisanych w JSX.
- Typy tabel generowane z bazy. Po każdej migracji: `supabase gen types`.
- Każdy ekran obsługuje 4 stany: ładowanie (szkielet), pusty, błąd z przyciskiem „Spróbuj ponownie”, dane.
- Nawigacja przez trasy, nie modale. Modal tylko dla skanera QR, potwierdzeń i arkuszy filtrów.

### Role i gdzie pracują

| Rola | Gdzie | Co robi |
| --- | --- | --- |
| Student | Aplikacja mobilna | Odkrywa, robi check-in, zbiera XP, odbiera nagrody |
| Organizator (instytucja) | Panel webowy | Dodaje wydarzenia i questy, wyświetla kod QR na wejściu, widzi frekwencję |
| Partner (kawiarnia) | Panel webowy + prosty ekran „Zatwierdź odbiór” | Dodaje nagrody, potwierdza ich wydanie |
| Admin | Panel webowy | Zatwierdza treści, zarządza użytkownikami i uczelniami |

## Backend i bezpieczeństwo

Zasada nadrzędna: telefonowi nie ufamy. Wszystko, co daje wartość (XP, żetony, nagrody, miejsce w rankingu), przyznaje baza po własnej weryfikacji. Aplikacja tylko prosi. Obecny backend już w dużej mierze tak działa. Poniżej to, co zostaje, i to, co trzeba dodać.

### Check-in odporny na oszustwa

To serce aplikacji. Jeśli da się zbierać punkty z kanapy, partnerzy przestaną ufać danym.

1. Organizator wyświetla na wejściu (tablet, telefon, wydruk z ekranu panelu) **rotujący kod QR**, zmieniający się co 30 s. Kod to podpis HMAC: id wydarzenia + okno czasowe + sekret wydarzenia, który nigdy nie opuszcza serwera.
2. Student skanuje kod. Aplikacja wysyła: kod, współrzędne GPS i ich dokładność.
3. Funkcja w bazie sprawdza po kolei: zalogowany, kod ważny w bieżącym lub poprzednim oknie, wydarzenie trwa (z marginesem 30 min przed i po), odległość do 150 m przy dokładności GPS do 100 m, brak wcześniejszego check-inu (unikalny indeks na użytkownik + wydarzenie), maks. 10 prób na minutę.
4. Dopiero wtedy w jednej transakcji: zapis check-inu, XP, postęp questów, pieczątka w paszporcie.
5. Do bazy trafia odległość i wynik, a nie surowe współrzędne. Mniej danych osobowych, mniejsze ryzyko.

Dla miejsc bez organizatora na miejscu (np. zabytek na szlaku) działa statyczny kod QR na naklejce plus GPS. Takie punkty dają mniej XP. Później można dodać Play Integrity i App Attest, żeby odrzucać zmodyfikowane aplikacje.

### Odbiór nagrody

1. Student klika „Odbierz”. Baza w transakcji sprawdza saldo i dostępność, blokuje żetony i tworzy jednorazowy kod ważny 5 minut.
2. Aplikacja pokazuje duży kod QR i 6 cyfr do przepisania.
3. Barista skanuje kod lub wpisuje cyfry w panelu partnera. Dopiero wtedy odbiór jest potwierdzony, a żetony zdjęte na stałe.
4. Jeśli nikt nie potwierdzi w 5 minut, blokada wygasa i żetony wracają.

### Lista zabezpieczeń

| Obszar | Co robimy | Stan obecny |
| --- | --- | --- |
| Sesja na telefonie | Szyfrowanie: klucz AES w expo-secure-store, zaszyfrowana sesja w AsyncStorage (wzorzec LargeSecureStore z dokumentacji Supabase) | AsyncStorage bez szyfrowania |
| Klucz Google Places | Edge Function jako pośrednik: wymaga zalogowania, limit zapytań na użytkownika, klucz ograniczony w Google Cloud do Places API | Klucz w paczce aplikacji |
| RLS | Domyślnie wszystko zablokowane. Polityka na każdą tabelę i rolę. Test pgTAP dla każdej polityki | Włączony, bez testów |
| Funkcje SECURITY DEFINER | `SET search_path = ''`, pełne nazwy tabel, sprawdzenie `auth.uid()` i roli na początku, `REVOKE` od `anon` i `public` | W większości zrobione |
| Role | Z tabeli ról lub z custom access token hook. Nigdy z `user_metadata`, które użytkownik może sam zmienić | Tabela ról, do zachowania |
| Rejestracja | Potwierdzenie e-mail, hasło min. 10 znaków, CAPTCHA (Cloudflare Turnstile), limity Supabase Auth. Logowanie Apple + Google (Apple jest wymagane na iOS, jeśli jest Google) | Tylko e-mail |
| Wiek | Oświadczenie o wieku min. 16 lat przy rejestracji. W Polsce młodsi potrzebują zgody rodzica na przetwarzanie danych | Brak |
| Panel webowy | Obowiązkowe MFA dla adminów i organizatorów, ciasteczka SameSite, nagłówki CSP, CORS tylko dla własnej domeny | Panel nie istnieje |
| Pliki | Bucket z politykami: tylko JPEG/PNG/WebP, max 5 MB, ścieżka z id użytkownika, usuwanie metadanych EXIF (w tym lokalizacji) | Do sprawdzenia |
| Przekierowania | Tylko schemat aplikacji i własna domena. Usunięcie `exp://**` przed produkcją | Opisane w docs/security.md |
| Sekrety | `service_role` tylko w Edge Functions i panelu po stronie serwera. Sekrety w EAS i Vercel. Skan gitleaks w CI | Skrypt skanujący jest |
| Dziennik zdarzeń | Tabela audytu dla akcji admina i organizatora: kto, co, kiedy | Częściowo dla XP |
| Zależności | Renovate lub Dependabot, `npm audit` w CI | `npm audit` jest |
| Usuwanie konta | Zostaje Edge Function, dodany eksport danych (RODO) | Jest |

### RODO i dane dla partnerów

Model biznesowy zakłada sprzedaż analityki (DaaS), więc to trzeba zaprojektować od pierwszego dnia:

- Partnerzy i miasto widzą wyłącznie dane zbiorcze. Komórka mapy cieplnej lub wykresu pokazuje się dopiero od 10 osób. Mniejsze grupy są ukryte.
- Osobne zgody: lokalizacja (tylko podczas używania aplikacji), powiadomienia, analityka. Każdą można wycofać w ustawieniach.
- Polityka prywatności i regulamin po polsku i angielsku, link w aplikacji i w sklepach.
- Okresy przechowywania: wyniki check-inów tak długo, jak istnieje konto. Logi techniczne 30 dni.
- Przed sprzedażą danych pierwszemu partnerowi warto skonsultować się z prawnikiem od ochrony danych. To nie jest porada prawna, tylko lista rzeczy do sprawdzenia.

## Płynność i wydajność

Płynność to w praktyce trzy rzeczy: ekran pojawia się od razu, przewijanie nie gubi klatek, a akcja daje odpowiedź w ułamku sekundy. Każda z nich ma swój mierzalny cel.

### Cele do mierzenia

| Miara | Cel | Jak mierzyć |
| --- | --- | --- |
| Start aplikacji do pierwszego ekranu z danymi | poniżej 2 s na średnim Androidzie (np. Galaxy A54) | Sentry Performance, build produkcyjny |
| Przejście między ekranami | poniżej 300 ms, bez pustego ekranu | Nagranie ekranu, liczenie klatek |
| Przewijanie listy 100 wydarzeń | 60 kl./s, zero białych pól | Monitor wydajności React Native |
| Reakcja na dotyk | natychmiast: zmiana stanu przycisku poniżej 100 ms | Ręcznie, na urządzeniu |
| Rozmiar paczki JS | poniżej 3 MB | `npx expo export` + analiza |

Testujemy zawsze na buildzie produkcyjnym i na tańszym Androidzie. Tryb deweloperski i iPhone zawyżają wrażenie płynności.

### Techniki

- **Cache danych (TanStack Query).** Lista wydarzeń zostaje w pamięci. Powrót na ekran pokazuje ją od razu i odświeża w tle. Cache zapisany na dysku, więc po ponownym uruchomieniu aplikacja nie startuje pusta.
- **Wstępne pobieranie.** Dotknięcie karty wydarzenia od razu pobiera jego szczegóły. Ekran szczegółów startuje z danymi z listy (tytuł, zdjęcie) i dociąga resztę.
- **Optymistyczne akcje.** „Wybieram się” i obserwowanie organizatora zmieniają się natychmiast. Przy błędzie wracają i pokazują krótki komunikat.
- **Szkielety zamiast spinnerów.** Szare kształty w miejscu treści o tych samych wymiarach, więc nic nie skacze po załadowaniu.
- **Obrazy.** expo-image z cache na dysku, blurhash zapisany w bazie przy uploadzie, miniatury z Supabase Storage w rozmiarze ekranu (np. 600 px zamiast 4000 px).
- **Listy.** FlashList z ustalonym typem elementu, memo na komponentach wierszy, stronicowanie po 20.
- **Mapa.** Ładowana dopiero po wejściu na zakładkę mapy, nie na ekranie głównym. Grupowanie pinezek przy oddaleniu. Na głównej zamiast żywej mapy statyczny podgląd.
- **Animacje na wątku UI.** Wyłącznie Reanimated, bez animacji z JS. Przejścia współdzielonego zdjęcia z listy do szczegółów.
- **Realtime z umiarem.** Subskrypcje tylko na powiadomienia i aktualny ekran wydarzenia, odpinane po wyjściu z ekranu.
- **Tryb offline.** Ostatnio pobrane wydarzenia, paszport i profil dostępne bez sieci. Pasek „Brak połączenia” zamiast błędów na każdym ekranie.
- **Fonty.** Tylko używane wagi: Newsreader 500, Figtree 400/500/600. Ładowane przed ukryciem ekranu powitalnego, więc tekst nie przeskakuje.

## Ekrany

Aplikacja ma 4 zakładki: Główna, Odkrywaj, Questy, Profil. Każdy ekran ma jedno zadanie. Wszystko inne trafia na ekran szczegółów albo znika.

### 1. Powitanie i logowanie

- 3 krótkie plansze: „Chodź na wydarzenia”, „Zbieraj pieczątki”, „Odbieraj nagrody w lubelskich kawiarniach”. Zdjęcie z Lublina plus jedno zdanie. Można pominąć.
- Logowanie: Apple, Google, e-mail. Rejestracja e-mailem w 2 krokach: e-mail i hasło, potem imię.
- Po rejestracji: wybór uczelni z listy z wyszukiwarką (można pominąć – „Nie studiuję”), potem e-mail studencki z kodem 6 cyfr („Pomiń, dodam później”), plansza o lokalizacji „Potrzebujemy jej tylko przy check-inie” (systemowa prośba dopiero przy pierwszym check-inie), zgoda na powiadomienia (można pominąć).
- Usuwamy: hero „Your city. Your adventure.” przed zalogowaniem.

### 2. Główna

Odpowiada na pytanie „co mogę dziś zrobić?”.

1. Pasek: powitanie „Dobry wieczór, Tomek” i ikona powiadomień z kropką, gdy są nowe. Bez awatara (jest w zakładce Profil).
2. Jeśli coś trwa: jedna duża karta „Teraz” ze zdjęciem, nazwą (Newsreader 24), miejscem, godziną i przyciskiem „Jestem na miejscu”, który otwiera skaner. Przy kilku trwających wydarzeniach pierwsze jest dużą kartą, a pozostałe pod nią krótkimi wierszami „Trwa też: [nazwa] · [miejsce]” bez przycisku (dotknięcie otwiera szczegóły).
3. „Dziś i jutro”: 3–5 wydarzeń jako wiersze listy (miniatura, nazwa, „jutro 19:00 · Teatr NN”) i link „Wszystkie”.
4. „Twój aktywny quest”: nazwa, „2 z 4 miejsc”, cienki pasek postępu. Brak aktywnego questu: propozycja jednego.
5. „Uczelnie w tym miesiącu”: 3 pierwsze miejsca w jednej linijce każde i Twoja uczelnia, jeśli jest niżej. Link do pełnego rankingu.

- Usuwamy: mapę aktywności z głównej (przechodzi do Odkrywaj), plakietkę „4 events…”, ikony przy liczbach, wersalikowe etykiety.

### 3. Odkrywaj

1. Tytuł „Odkrywaj” i przełącznik Lista / Mapa w prawym górnym rogu.
2. Wyszukiwarka: wydarzenia, miejsca, organizatorzy w jednym polu. Wyniki pogrupowane.
3. Filtry w jednym rzędzie: Dziś, Ten weekend, Za darmo, Po angielsku, Kategorie (otwiera arkusz z: muzyka, teatr, wystawy, film, spacery, warsztaty). Bez wypełnienia: wybrany ma obrys 1,5 px i tekst w `primary` (600), niewybrany obrys `border` i tekst `textSecondary`.
4. Lista pogrupowana po dniach („Dziś”, „Jutro”, „Sobota 12 grudnia”). Wiersz: zdjęcie 72×72, nazwa, „19:00 · Centrum Spotkań Kultur”, a pod spodem jedno zdanie, np. „Za darmo · +50 XP”. Trwające wydarzenie ma kropkę w kolorze akcentu i słowo „Trwa”.
5. Mapa: pinezki grupowane, dotknięcie otwiera arkusz z kartą wydarzenia na dole ekranu.

- Usuwamy: zakładki Events/Organizers (organizatorzy są w wynikach wyszukiwania), czerwony pasek przy krawędzi karty, liczniki z ikonami.

### 4. Szczegóły wydarzenia

1. Zdjęcie na całą szerokość (ok. 40% wysokości ekranu), przyciski wstecz i udostępnij na półprzezroczystym tle.
2. Nazwa (Newsreader 28), organizator jako link.
3. Blok faktów, każdy w osobnej linii: data i godzina, miejsce z linkiem do nawigacji, cena, język, nagroda („50 XP i pieczątka do paszportu”).
4. Opis, zwinięty po 5 liniach.
5. „Wybiera się 34 osób” jako zwykły tekst.
6. Przycisk przyklejony do dołu ekranu: przed wydarzeniem „Wybieram się”, w trakcie „Zrób check-in”, po check-inie „Byliście tu · +50 XP” bez akcji.

### 5. Check-in

1. Skaner na pełnym ekranie z ramką i podpisem „Zeskanuj kod przy wejściu”.
2. Po zeskanowaniu: krótka wibracja, ekran sukcesu z pieczątką, która „wbija się” do paszportu (jedna animacja, ok. 1 s), liczba XP, ewentualny postęp questu. Przycisk „Gotowe”.
3. Błędy po ludzku: „Jesteś za daleko od wejścia (ok. 400 m)”, „Ten kod już wygasł, zeskanuj nowy”, „To wydarzenie zaczyna się o 19:00”.

### 6. Questy

1. Sekcje: „W trakcie”, „Dostępne”, „Ukończone” (zwinięte).
2. Karta questu: zdjęcie, nazwa, „4 miejsca · ok. 2 godz. · 200 XP”, pasek postępu, jeśli zaczęty.
3. Szczegóły questu: opis, lista punktów w kolejności z mini mapą trasy, zaliczone punkty z ptaszkiem i datą, nagroda za ukończenie.
4. Questy czasowe („tylko dziś, 2× XP”) z odliczaniem w jednej linijce tekstu.

### 7. Profil

1. Imię (Newsreader 32), „Poziom 3 · Odkrywca”, uczelnia. Awatar okrągły 64 px. Zdjęcie albo inicjały na spokojnym tle.
2. Jeden blok postępu: „1 240 XP” dużymi cyframi, pasek i „260 XP do poziomu Influencer”. Obok „35 żetonów do wydania”.
3. Paszport: siatka pieczątek 3 w rzędzie, zebrane w kolorze, brakujące jako delikatny kontur. Pieczątki projektujemy jako proste ilustracje miejsc (Brama Krakowska, Zamek, Teatr NN), nie ikony z zestawu.
4. Nagrody: dostępne teraz na górze, reszta z informacją „brakuje 15 żetonów” zamiast kłódki.
5. Historia: lista ostatnich check-inów.
6. Ustawienia (ikona w rogu): język, motyw, powiadomienia, zgody, uczelnia, eksport danych, wyloguj, usuń konto.

- Usuwamy: kartę w karcie, wersalikowe „TOTAL XP”, wielkie zero w serifie.

### 8. Nagroda

Zdjęcie, nazwa, partner z adresem i godzinami otwarcia, koszt, warunki („raz na osobę w miesiącu”). Przycisk „Odbierz” otwiera ekran z kodem QR, 6 cyframi i odliczaniem 5:00. Po potwierdzeniu przez baristę kod zamienia się w „Odebrane ✓”.

### 9. Ranking i profil uczelni

- Ranking: przełącznik „Ten miesiąc / Cały rok”. Wiersz: miejsce, nazwa uczelni, XP. Top 3 wyróżnione kolorem cyfry miejsca (złoto, srebro, brąz), bez medali. Twoja uczelnia podświetlona.
- Zasada uczciwości do decyzji: średnia XP na aktywnego studenta zamiast sumy, żeby mała uczelnia miała szansę z dużą.
- Profil uczelni: pełna nazwa z polskimi znakami, logo, liczba aktywnych studentów, miejsce, historia podium. Pusty stan: „Ranking ruszył w grudniu. Pierwsze podium poznamy w styczniu.”

### 10. Organizator

Logo, nazwa, krótki opis, przycisk „Obserwuj”, nadchodzące wydarzenia, aktywne questy, komunikaty.

### 11. Powiadomienia

Lista pogrupowana na „Nowe” i „Wcześniej”. Rodzaje: zmiana w wydarzeniu, na które się wybierasz, nowe wydarzenie obserwowanego organizatora, przypomnienie godzinę przed, nagroda w zasięgu żetonów. Limit: maks. 1 push dziennie, poza zmianami w wydarzeniach.

### Panel webowy (osobna aplikacja)

- **Organizator:** pulpit z frekwencją, lista wydarzeń ze statusami (szkic, do akceptacji, opublikowane), formularz wydarzenia z podglądem karty, tryb „Ekran wejścia” z rotującym QR na pełnym ekranie, kreator questu (wybór miejsc na mapie, kolejność, nagroda), komunikaty do obserwujących.
- **Partner:** lista nagród, ekran „Potwierdź odbiór” (skaner lub 6 cyfr), statystyka odbiorów.
- **Admin:** kolejka akceptacji z porównaniem zmian, użytkownicy i role, uczelnie, dziennik zdarzeń.

## Etapy budowy

Całość to 11 etapów i około 14 tygodni przy ok. 20 godzinach pracy tygodniowo z pomocą AI. Każdy etap kończy się działającym kawałkiem aplikacji, który da się pokazać na telefonie. Nie przechodzimy dalej, dopóki nie są spełnione kryteria odbioru.

| Etap | Tygodnie |
| --- | --- |
| 0. Design | 1–2 |
| 1. Fundament techniczny | 2–3 |
| 2. Backend od czysta | 3–4 |
| 3. Logowanie i onboarding | 4 |
| 4. Wydarzenia | 5–6 |
| 5. Check-in, XP, paszport | 6–7 |
| 6. Questy | 8 |
| 7. Nagrody, profil, ranking | 9 |
| 8. Szlif | 10 |
| 9. Panel webowy | 10–12 |
| 10. Beta i wydanie | 13–14 |

Etapy częściowo się nakładają: panel webowy powstaje równolegle ze szlifem aplikacji, a beta rusza dopiero po obu.

### Etap 0. Design (tydzień 1–2)

- [ ] Rozstrzygnąć pytania z sekcji „Decyzje strategiczne” (waluty, mapa cieplna, nazwa)
- [ ] Zebrać 20–30 własnych zdjęć Lublina lub zdjęć z licencją (Zamek, Brama Krakowska, CSK, Teatr NN, kampusy)
- [ ] Zaprojektować 3 ekrany w nowym stylu: Główna, Odkrywaj, Profil. Porównać ze starymi screenami
- [ ] Przetestować pary fontów Newsreader + Figtree i Source Serif 4 + Instrument Sans na tych ekranach
- [ ] Zaprojektować pozostałe ekrany i stany: pusty, błąd, ładowanie, ciemny motyw
- [ ] Zaprojektować 6 pierwszych pieczątek paszportu

Odbiór: wszystkie ekrany z sekcji „Ekrany” zaprojektowane w jasnym i ciemnym motywie. Pokazane 3–5 studentom. Ich uwagi wprowadzone.

### Etap 1. Fundament techniczny (tydzień 2–3)

- [x] Nowe repozytorium z pnpm workspaces według struktury z sekcji „Architektura”
- [x] Expo w najnowszym SDK, TypeScript strict, ESLint, Prettier
- [x] `theme/tokens.ts` z kolorami, fontami i odstępami. Reguła ESLint blokująca kolory wpisane na sztywno
- [x] Komponenty `ui/`: Text, Button, Card, Chip, ListItem, Sheet, Screen, Image, EmptyState, Skeleton, każdy z podglądem w ekranie deweloperskim
- [x] Nawigacja: 4 zakładki i puste ekrany
- [x] TanStack Query, Sentry, i18next ze szkieletem plików PL/EN
- [x] GitHub Actions: lint, typy, testy, skan sekretów przy każdym pushu
- [x] EAS: profile development, preview, production

Odbiór: aplikacja instaluje się na iPhonie i Androidzie przez EAS. Zakładki działają. Ekran z komponentami wygląda jak w projekcie w obu motywach. CI jest zielone.

### Etap 2. Backend od czysta (tydzień 3–4)

- [ ] Nowy projekt Supabase (osobno: dev i produkcja) – zakłada właściciel projektu, na razie tylko dev
- [x] Przejrzeć 61 starych migracji i złożyć jedną `0001_baseline.sql` z końcowym stanem tabel, polityk i funkcji
- [x] Każda funkcja SECURITY DEFINER: `search_path = ''`, sprawdzenie użytkownika i roli, `REVOKE` od anon
- [x] Nowy check-in z rotującym QR (HMAC, okna 30 s), limitem prób i zapisem odległości zamiast współrzędnych
- [x] Check-in w miejscu bez wydarzenia (`check_in_venue`) zaliczający punkty questów
- [x] Nowy odbiór nagrody z blokadą żetonów i kodem na 5 minut
- [x] Edge Function `places-search` jako pośrednik do Google Places
- [x] Testy pgTAP: każda tabela i rola, check-in (za daleko, za wcześnie, dwa razy, stary kod), nagroda (brak żetonów, dwa odbiory naraz)
- [x] Seed (zakres zmniejszony): 10 realnych miejsc w Lublinie, 8 wydarzeń, 1 quest, 2 nagrody, 3 uczelnie, konta testowe w każdej roli. Zdjęć jeszcze brak (plansze `surfaceAlt`), współrzędne przybliżone – sprawdzić przed testem w terenie

Odbiór: `supabase db reset` buduje bazę od zera bez błędów. Wszystkie testy pgTAP przechodzą. Próba przyznania sobie XP z poziomu zwykłego użytkownika jest odrzucana.

### Etap 3. Logowanie i onboarding (tydzień 4)

- [x] Szyfrowane przechowywanie sesji (LargeSecureStore)
- [x] Rejestracja e-mail z potwierdzeniem kodem 6 cyfr (zamiast linku – patrz niżej)
- [x] Logowanie Apple (natywnie) i Google (przez przeglądarkę) – kod gotowy, ukryte flagami `EXPO_PUBLIC_AUTH_APPLE` / `EXPO_PUBLIC_AUTH_GOOGLE`
- [ ] Założyć konto Apple Developer, Services ID i klucz `.p8`; klienta OAuth w Google Cloud; wpisać w Supabase i włączyć flagi. Google na iOS tylko razem z Apple (App Store 4.8) – pilnuje tego `visibleSocialProviders`
- [x] CAPTCHA (Cloudflare Turnstile) przy rejestracji, logowaniu i resecie hasła, potwierdzenie wieku 16+
- [ ] Produkcyjny klucz Turnstile: site key w `EXPO_PUBLIC_TURNSTILE_SITE_KEY`, sekret w Supabase, domena `culturequest.pl` (origin WebView) na liście w Cloudflare
- [x] Plansze powitalne, wybór uczelni, wyjaśnienie lokalizacji, zgoda na powiadomienia
- [x] Uczelnia bez ręcznego zatwierdzania: e-mail logowania z domeny uczelni = od razu zweryfikowana; inaczej kod 6 cyfr na e-mail studencki (15 min, 5 prób, 3 kody/h, jeden e-mail = jedno konto). Admin nadal może zmienić status (wpis w `audit_log`)
- [ ] Dostawca poczty w chmurze dla Edge Function `student-email-code` (lokalnie Mailpit; w chmurze zwraca `mail_not_configured`). Do decyzji: np. Resend lub SMTP Supabase
- [x] Reset hasła kodem 6 cyfr z maila
- [ ] Deep linki (potwierdzenie e-maila, reset hasła) dopiero w buildzie produkcyjnym; wtedy usunąć `exp://**` z `additional_redirect_urls`

Odbiór: nowy użytkownik przechodzi od instalacji do ekranu głównego w mniej niż 60 s. Po zamknięciu i otwarciu aplikacji jest dalej zalogowany.

### Etap 4. Wydarzenia (tydzień 5–6)

- [x] Ekran Odkrywaj: lista pogrupowana po dniach, filtry, wyszukiwarka (szukanie i filtry w Postgresie – `search_events`, migracja 0003; strony po 20, horyzont 30 dni, debounce 300 ms)
- [ ] Wyniki wyszukiwania pogrupowane na Wydarzenia / Miejsca / Organizatorzy – razem z profilem organizatora (etap 7); na razie szukanie po miejscu i organizatorze zwraca ich wydarzenia
- [x] Widok mapy z grupowaniem pinezek i arkuszem karty (`react-native-maps` + `supercluster`, pinezka = miejsce)
- [x] Szczegóły wydarzenia: start z danymi z listy i zdjęciem z cache, prefetch przy dotknięciu
- [ ] Przejście współdzielonego zdjęcia z listy do szczegółów – sprawdzić w etapie 8 (w Reanimated 4 nadal eksperymentalne)
- [x] „Wybieram się” z optymistyczną aktualizacją
- [x] Ekran Główna: Teraz, Dziś i jutro
- [x] Szkielety ładowania, puste stany, obsługa braku sieci (NetInfo → `onlineManager`, pasek „Brak połączenia”)
- [x] Profil, paszport i historia z bazy (`get_my_profile`, `my_passport`, `check_ins`); sekcje bez backendu (nagrody, quest i ranking na Głównej) zalogowany użytkownik widzi dopiero w swoich etapach – mocki tylko w „Pomiń logowanie”
- [ ] Test płynności na średnim Androidzie (build preview): 120 wydarzeń z `supabase/seeds/scroll_test_events.sql`

Odbiór: przewijanie 100 wydarzeń bez gubienia klatek na średnim Androidzie. Powrót na listę pokazuje dane od razu. Cele z sekcji „Płynność” spełnione.

### Etap 5. Check-in, XP i paszport (tydzień 6–7)

- [x] Skaner QR z obsługą uprawnień do aparatu (`expo-camera`, modal `check-in/scan`; kod QR decyduje o miejscu)
- [x] Systemowa prośba o lokalizację przy pierwszym check-inie (najpierw jedno zdanie wyjaśnienia; odmowa, przybliżona lokalizacja i wyłączony GPS prowadzą do ustawień). GPS zbiera odczyty od otwarcia skanera, po zeskanowaniu czeka do 8 s na dokładność ≤25 m
- [x] Wywołanie funkcji check-in, ekran sukcesu z animacją pieczątki i wibracją (pieczątka „wbija się” ok. 0,9 s, wibracja w chwili uderzenia, przy „ogranicz ruch” bez animacji; „+50 XP · +5 żetonów”, nowy poziom, ukończony quest)
- [x] Komunikaty błędów po polsku i angielsku dla każdego przypadku odrzucenia (przy „za daleko” także dokładność GPS, gdy była słaba; dziennik prób w `__DEV__`)
- [x] Poziomy i XP na profilu, paszport z pieczątkami (z etapu 4, po check-inie odświeżane). Pieczątki jako okręgi z `short_name`, ilustracje miejsc później – osobne zadanie w etapie 8
- [x] Tymczasowa strona testowa z rotującym QR (zanim powstanie panel): w aplikacji Profil → „Kod QR do testów” (`dev/qr`, z dziennikiem prób check-inu), na laptopie `pnpm qr:test`; wydarzenie „trwa teraz” w dowolnym miejscu: `supabase/seeds/field_test_event.sql`
- [x] Współrzędne 10 miejsc z seeda z OpenStreetMap (wejście główne, gdzie jest w OSM, inaczej budynek); poprawki z terenu po sprawdzeniu w Lublinie
- [ ] Projekt `culturequest-dev` w chmurze według `docs/CLOUD_DEV.md` (migracje, funkcje, konta testowe z `supabase/seeds/cloud_dev.sql`, `pnpm --filter mobile env:cloud`)

Odbiór: test w terenie w 2 miejscach w Lublinie. Check-in działa przy wejściu. Z odległości 500 m, ze zdjęcia kodu sprzed 2 minut i drugi raz tego samego dnia jest odrzucany.

### Etap 6. Questy (tydzień 8)

- [ ] Lista questów z sekcjami W trakcie / Dostępne / Ukończone
- [ ] Szczegóły questu z mapą trasy i listą punktów
- [ ] Zaliczanie punktów przez check-in, nagroda za ukończenie
- [ ] Questy czasowe z mnożnikiem XP

Odbiór: przejście całego questu z 3 punktami w terenie. Postęp widoczny na głównej i w profilu.

### Etap 7. Nagrody, profil, ranking (tydzień 9)

- [x] Profil uczelni: ukryć sekcję „historia podium” – od etapu 2 baza nie ma sezonów rankingu, więc nie ma dla niej danych
- [x] Lista i szczegóły nagród, odbiór z kodem QR i odliczaniem (migracja 0005: `my_rewards`, `my_redemption`, `redeem_reward_cancel`; modal `reward/redeem/[id]`)
- [x] Tymczasowy ekran partnera „Potwierdź odbiór” (6 cyfr, `partner/confirm`) – do czasu panelu z etapu 9
- [x] Profil z blokiem postępu, paszportem, historią
- [x] Ranking uczelni (miesiąc / rok) i profil uczelni; liczba aktywnych studentów tylko od progu 5. Seed `supabase/seeds/ranking_test.sql`
- [x] Ustawienia: język, motyw (zostają po wylogowaniu), eksport danych, usunięcie konta (migracja 0006). Zgody → etap 10, powiadomienia → etap 8
- [x] Ustawienia: e-mail studencki (ekrany `StudentEmailScreen` / `StudentEmailCodeScreen` z `features/university`), zmiana uczelni, wyloguj

Odbiór: pełna ścieżka od check-inu do odebrania kawy w kawiarni partnerskiej. Dwa jednoczesne odbiory tej samej nagrody są niemożliwe.
Stan: logika i testy gotowe (pgTAP `05_rewards`, `13_rewards_app`, `14_account`); przejście na dwóch telefonach do zrobienia – lista w `docs/etap-7-raport.md`.

### Etap 8. Szlif (tydzień 10)

- [ ] Powiadomienia push (Expo Push przez Edge Function) z limitem dziennym
- [ ] Profil organizatora z obserwowaniem (przeniesione z etapu 7, razem z push: obserwowanie ma sens, gdy przychodzą powiadomienia o nowych wydarzeniach)
- [ ] Pełne tłumaczenie PL/EN sprawdzone przez człowieka
- [ ] Dostępność: VoiceOver i TalkBack na każdym ekranie, powiększony tekst 130%, kontrast
- [ ] Tryb offline dla profilu, paszportu i ostatnich wydarzeń
- [ ] Przegląd wszystkich ekranów z zasadami z sekcji „Kierunek wizualny”
- [ ] Ilustrowane pieczątki paszportu (proste ilustracje miejsc: Brama Krakowska, Zamek, Teatr NN… – projekt z etapu 0) zamiast okręgów z `short_name`: `passport/components/Stamp.tsx` i `check-in/components/StampImpact.tsx`; miejsce bez ilustracji zostaje przy okręgu

Odbiór: każdy ekran da się obsłużyć czytnikiem ekranu. Brak tekstów po angielsku w wersji polskiej.

### Etap 9. Panel webowy (tydzień 10–12)

- [ ] Next.js, logowanie z MFA, role
- [ ] Organizator: wydarzenia, ekran wejścia z QR, kreator questu, statystyki frekwencji
- [ ] Partner: nagrody, potwierdzanie odbioru. Od migracji 0005 kolumn `rewards.rejection_reason`, `reviewed_by`, `created_by` nie czyta przez API nikt (także partner i admin) – panel potrzebuje do nich własnego RPC
- [ ] Admin: kolejka akceptacji, użytkownicy, dziennik zdarzeń
- [ ] Statystyki zbiorcze z progiem min. 10 osób. Usunięcie konta (0006) kasuje jego check-iny i odbiory, więc historia statystyk partnerów spada – jeśli ma przetrwać, potrzebne liczniki zbiorcze zapisywane w chwili zdarzenia

Odbiór: osoba spoza projektu (np. znajomy z CSK) dodaje wydarzenie bez instrukcji w mniej niż 10 minut.

### Etap 10. Beta i wydanie (tydzień 13–14)

- [ ] Polityka prywatności, regulamin, karty w App Store i Google Play, zrzuty ekranu
- [ ] Ustawienia: zmiana hasła dla zalogowanego (odłożona z etapu 7)
- [ ] Ustawienia: zgody (odłożone z etapu 7) i adres kontaktowy w komunikacie o usuwaniu kont pracowników (dziś „Skontaktuj się z nami” bez adresu)
- [ ] Zamknięta beta: TestFlight i Google Play testy wewnętrzne, 20–30 studentów, 2–3 instytucje, 2 kawiarnie
- [ ] Ankieta po tygodniu, poprawki
- [ ] Przegląd bezpieczeństwa z listy z sekcji „Backend i bezpieczeństwo” punkt po punkcie
- [ ] Klucz Google Maps SDK dla Androida: w Google Cloud ograniczony do pakietu `pl.culturequest.app` i SHA-1 klucza podpisu (EAS i Google Play App Signing), ustawiony jako zmienna środowiskowa EAS `GOOGLE_MAPS_ANDROID_API_KEY` (czyta ją `app.config.ts`). Bez niego mapa w buildzie na Androida jest pusta
- [ ] Wysłanie do recenzji Apple i Google

Odbiór: zero awarii na 100 sesji w Sentry podczas bety. Aplikacja zaakceptowana w obu sklepach.

## Testy, jakość, wdrożenie

Najwięcej testów idzie tam, gdzie błąd kosztuje: w bazę (punkty, nagrody, uprawnienia). Ekrany testujemy głównie ręcznie i kilkoma scenariuszami end-to-end.

| Poziom | Narzędzie | Co obejmuje | Kiedy się uruchamia |
| --- | --- | --- | --- |
| Baza | pgTAP (`supabase test db`) | Każda polityka RLS, check-in, nagrody, XP, questy | Każdy push |
| Logika aplikacji | Jest | Formatowanie dat, poziomy XP, walidacja formularzy | Każdy push |
| Komponenty | React Native Testing Library | Komponenty `ui/` i stany ekranów (ładowanie, pusty, błąd) | Każdy push |
| End-to-end | Maestro | 5 ścieżek: rejestracja, check-in, quest, odbiór nagrody, zmiana języka | Przed każdym wydaniem |
| Ręcznie | Lista kontrolna | Oba systemy, oba motywy, powiększony tekst, brak sieci, tani Android | Przed każdym wydaniem |

### Środowiska

- **Lokalne:** Supabase CLI w Dockerze, dane z seeda.
- **Dev:** osobny projekt Supabase, build „preview” z EAS dla testerów.
- **Produkcja:** osobny projekt Supabase z kopiami zapasowymi (plan Pro: codzienne kopie, odtworzenie do punktu w czasie jako dodatek).

### Wydawanie

1. Zmiana trafia do gałęzi, CI musi być zielone.
2. Migracje bazy idą najpierw na dev, potem na produkcję przez `supabase db push` z GitHub Actions. Nigdy ręcznie w panelu.
3. Poprawki w samym JS idą przez EAS Update, bez czekania na recenzję sklepu.
4. Zmiany w kodzie natywnym (nowe uprawnienia, biblioteki) wymagają nowego buildu i recenzji.
5. Każde wydanie ma numer wersji i krótką notę zmian.

### Definicja „gotowe” dla każdej funkcji

- [ ] Działa na iOS i Androidzie, w jasnym i ciemnym motywie
- [ ] Ma stany: ładowanie, pusty, błąd
- [ ] Teksty w PL i EN
- [ ] Działa z czytnikiem ekranu i przy powiększonym tekście
- [ ] Logika w bazie ma testy pgTAP
- [ ] Brak błędów w Sentry po 1 dniu testów

## Jak zacząć: pierwszy tydzień

Pierwszy tydzień to decyzje i wygląd, nie kod. Kod pisany przed zatwierdzeniem designu to właśnie to, co dało efekt „zrobione przez AI”.

| Dzień | Zadanie | Wynik |
| --- | --- | --- |
| 1 | Przeczytać ten plan, odpowiedzieć na 3 pytania z „Decyzji strategicznych” | Zamknięty zakres MVP |
| 2 | Zrobić lub zebrać zdjęcia Lublina. Wypisać 10 realnych miejsc i 15 wydarzeń do danych testowych | Folder ze zdjęciami i lista treści |
| 3 | Zaprojektować ekran Główna w nowym stylu, w dwóch wersjach fontów | 2 warianty do porównania |
| 4 | Wybrać wariant. Zaprojektować Odkrywaj i Profil | 3 ekrany w jednym stylu |
| 5 | Pokazać stare i nowe ekrany 3–5 znajomym ze studiów. Zapytać, które wyglądają bardziej naturalnie i czego nie rozumieją | Lista uwag |
| 6–7 | Poprawki. Spisać ostateczne tokeny (kolory, fonty, odstępy) | Zatwierdzony kierunek wizualny, start etapu 1 |

### Jak pracować z AI przy kodzie

- Do repozytorium dodaj plik `CLAUDE.md` / `AGENTS.md` z zasadami z sekcji „Kierunek wizualny” i „Zasady kodu”. Każdy asystent będzie się ich trzymał.
- Jedno zadanie z listy na jedną rozmowę. „Zbuduj ekran szczegółów wydarzenia według specyfikacji 4” zamiast „zrób aplikację”.
- Po każdym ekranie sprawdź go na telefonie z tą samą listą: jeden akcent, brak zbędnych ikon, brak kart w kartach, teksty z tłumaczeń.
- Zmiany w bazie zawsze z testem pgTAP w tym samym kroku.
