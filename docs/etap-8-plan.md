# Etap 8 – Szlif: plan

Gałąź proponowana: `feat/etap-8`. Źródło zakresu: `docs/PLAN.md` → „Etap 8. Szlif” oraz rzeczy odłożone w etapie 7
(`docs/etap-7-raport.md`). Ten plik jest planem: bez kodu, do zatwierdzenia przed startem.

Odbiór z PLAN.md: każdy ekran da się obsłużyć czytnikiem ekranu, a w wersji polskiej nie ma tekstów po angielsku.

## 1. Co już jest

**Baza:**
- `organization_follows` (RLS: własne obserwacje, wstawianie i usuwanie) i `user_notifications` (RLS: odczyt
  własnych i oznaczanie jako przeczytane).
- Trigger `private.notify_followers_of_event` zapisuje powiadomienie `followed_organization_event`, gdy
  wydarzenie obserwowanej organizacji zostaje zatwierdzone.
- `organizations` mają `logo_url`, `description`, `website_url` i `address` (0005).

**Aplikacja:**
- `features/notifications` (`api.ts`, `hooks.ts`): licznik nieprzeczytanych przy dzwonku na Głównej. Ekranu listy nie
  ma, dzwonek prowadzi do `notBuiltYet`.
- Zgoda na powiadomienia w onboardingu (`NotificationsScreen`) prosi tylko o systemowe uprawnienie, bez tokenu push.
- Stany offline: `onlineManager` + NetInfo, pasek „Brak połączenia”, cache na dysku dla `events, quests, passport,
  profile, leaderboard`.
- Pieczątki to okręgi z `short_name` (`passport/components/Stamp.tsx`, `check-in/components/StampImpact.tsx`).
- Ustawienia (etap 7) mają miejsce na sekcję „Powiadomienia”.

**Inne:** Edge Functions `places-search` i `student-email-code` (wzorzec sekretów i testów Deno).

## 2. Czego brakuje

1. Tokeny push: tabela, rejestracja z aplikacji, wysyłka (Expo Push przez Edge Function), limit 1 push dziennie poza
   zmianami w wydarzeniach (PLAN.md → „11. Powiadomienia”).
2. Rodzaje powiadomień z PLAN.md: zmiana w wydarzeniu, na które się wybierasz; przypomnienie godzinę przed;
   „nagroda w zasięgu żetonów”. Dziś jest tylko „nowe wydarzenie obserwowanego”.
3. Ekran listy powiadomień („Nowe” / „Wcześniej”) i oznaczanie jako przeczytane.
4. Profil organizatora (`/organizer/[id]`) z „Obserwuj” (przeniesiony z etapu 7) i wynikami wyszukiwania
   pogrupowanymi na Wydarzenia / Miejsca / Organizatorzy (odłożone z etapu 4).
5. Przegląd tłumaczeń przez człowieka, usunięcie nieużywanych kluczy (`profile.title`).
6. Dostępność na każdym ekranie (VoiceOver, TalkBack, 130%, kontrast) – w etapie 7 sprawdzone tylko w testach.
7. Ilustrowane pieczątki (zależą od grafik z etapu 0).
8. Przegląd wizualny wszystkich ekranów z zasadami 1–9.
9. Z etapu 7: ekran kodu nie gasi ekranu (`expo-keep-awake`, decyzja 1 w raporcie etapu 7).
10. Z etapu 4: przejście współdzielonego zdjęcia lista → szczegóły (Reanimated 4, eksperymentalne).

## 3. Problemy w bazie (do naprawy w migracji 0007)

- **Brak tabeli tokenów push.** Potrzebne `push_tokens` (user_id, token, platform, created_at, last_seen_at), RLS tylko
  na własne wiersze, unikalny token. Usuwane kaskadą przy usuwaniu konta (sprawdzić też eksport z 0006: token **nie**
  powinien trafić do eksportu albo trafić bez wartości – do decyzji, pytanie 3).
- **Limit dzienny** wymaga licznika wysyłek per użytkownik i dzień (Europe/Warsaw). Liczy go serwer, nie telefon.
- **Zmiana w wydarzeniu** nie ma triggera: trzeba wykryć zmianę `starts_at`, `venue_id` albo odwołanie dla osób
  z RSVP `going`.
- **Przypomnienie godzinę przed** wymaga harmonogramu (pg_cron albo zaplanowana Edge Function). W lokalnym Supabase
  pg_cron jest dostępny; w chmurze trzeba go włączyć.
- **Ranking i zmiana uczelni:** XP przypisywane według obecnej uczelni (problem z raportu etapu 7). Proponuję
  w tym etapie dodać `university_id` do `xp_transactions` przy `private.award` i liczyć ranking po nim. To zmiana
  logiki rankingu, więc z pgTAP.
- `user_notifications.payload` trzyma tytuł wydarzenia z chwili zapisu. Po zmianie tytułu lista pokaże stary tytuł;
  rozwiązanie: czytać tytuł z `events` w RPC listy.

## 4. Ekrany

| Ekran | Trasa | Co pokazuje | Stany |
| --- | --- | --- | --- |
| Powiadomienia | `notifications` | „Nowe” i „Wcześniej”, wiersz = jedno zdanie („CSK dodało: Koncert klezmerski, sob. 19:00”), stuknięcie otwiera wydarzenie i oznacza jako przeczytane | ład., pusty („Tu pojawią się nowości od obserwowanych miejsc.”), błąd, offline (cache, bez oznaczania) |
| Profil organizatora | `organizer/[id]` | logo albo plansza `surfaceAlt`, nazwa (serif), opis, adres, „Obserwuj” (outline; wypełniony tylko gdy to główna akcja), nadchodzące wydarzenia | ład., brak wydarzeń, błąd, nie znaleziono |
| Ustawienia → Powiadomienia | sekcja w `settings` | przełączniki rodzajów, informacja o limicie dziennym, stan uprawnienia systemowego z linkiem do ustawień telefonu | uprawnienie odmówione, brak sieci |
| Wyniki wyszukiwania | `discover` | trzy sekcje: Wydarzenia, Miejsca, Organizatorzy | jak dziś |

## 5. Zadania w kolejności

1. **Migracja 0007_notifications + pgTAP:** `push_tokens`, licznik dzienny, trigger zmian wydarzenia dla `going`,
   RPC `my_notifications(cursor)` (tytuł z `events`), `mark_notifications_read(ids)`, `register_push_token`,
   `unregister_push_token`. Test: RLS, limit dzienny, brak powiadomień dla cudzych RSVP, usunięcie konta kasuje
   tokeny, eksport bez tokenów.
2. **Edge Function `push-send`** (Deno, sekret dostępu Expo Push tylko w funkcji): pobiera kolejkę, pilnuje limitu,
   wysyła, usuwa martwe tokeny (`DeviceNotRegistered`). Testy Deno na logice limitu i mapowaniu odpowiedzi.
   Wyzwalanie: pg_cron co minutę albo webhook bazy – pytanie 1.
3. **Rejestracja tokenu w aplikacji:** po zgodzie w onboardingu i przy starcie (token się zmienia), wyrejestrowanie
   przy wylogowaniu i usuwaniu konta (`clearUserData` + RPC). **Uwaga Expo Go:** od SDK 53 Expo Go na Androidzie nie
   obsługuje zdalnych push; test push wymaga development builda – pytanie 2.
4. **Ekran powiadomień** + dzwonek na Głównej prowadzi do niego; testy RNTL (stany, oznaczanie, offline).
5. **Profil organizatora + „Obserwuj”** (optymistycznie z wycofaniem), wejście z karty wydarzenia i wyników
   wyszukiwania; pgTAP na follow/unfollow już jest – dopisać przypadki, jeśli dojdzie RPC.
6. **Wyniki wyszukiwania w 3 sekcjach** (rozszerzenie `search_events` albo osobne `search_places_and_orgs`; pgTAP).
7. **Ranking po uczelni z chwili zdobycia XP** (migracja 0008 albo w 0007; pgTAP z przypadkiem zmiany uczelni).
8. **Ustawienia → Powiadomienia** (rodzaje, stan uprawnienia).
9. **Keep-awake na ekranie kodu**, jeśli zgoda na `expo-keep-awake` (jedna linia w `RedeemScreen`).
10. **Dostępność – przegląd ekran po ekranie** z listą kontrolną (VoiceOver iOS, TalkBack Android, 130%, kontrast
    w obu motywach); poprawki z testami RNTL tam, gdzie się da.
11. **Tłumaczenia:** eksport kluczy do arkusza dla osoby sprawdzającej, poprawki, usunięcie nieużywanych kluczy,
    test „brak angielskiego w PL” (porównanie wartości PL i EN – identyczne poza nazwami własnymi = podejrzane).
12. **Offline dla profilu, paszportu i ostatnich wydarzeń:** sprawdzić start bez sieci z cache, czas życia cache,
    komunikaty. Bez nowych kluczy w `PERSISTED_QUERY_ROOTS` bez decyzji.
13. **Pieczątki ilustrowane** – jeśli są grafiki; inaczej przenieść do etapu 10.
14. **Przegląd wizualny** wszystkich ekranów z zasadami 1–9 i poprawki.

## 6. Pytania (z rekomendacją)

1. **Jak wyzwalać wysyłkę push?** Rekomendacja: pg_cron co minutę wywołuje Edge Function (prosto, jedno miejsce na
   limit). Alternatywa: webhook bazy przy każdym wpisie (szybciej, ale limit trudniej pilnować).
2. **Testy push wymagają development builda** (Expo Go nie dostaje zdalnych push na Androidzie). Rekomendacja:
   zrobić jeden build `development` przez EAS na ten etap, resztę dalej w Expo Go.
3. **Token push w eksporcie danych?** Rekomendacja: nie eksportować wartości tokenu (to identyfikator urządzenia,
   bez wartości dla użytkownika), tylko „powiadomienia włączone na N urządzeniach”.
4. **„Nagroda w zasięgu żetonów” jako push?** Rekomendacja: tylko jako wpis na liście, bez push (łatwo o spam).
5. **Ranking po uczelni z chwili XP – teraz czy po becie?** Rekomendacja: teraz (etap 8), zanim prawdziwi studenci
   zaczną zmieniać uczelnie.
6. **Kto sprawdza tłumaczenie EN?** Potrzebna osoba; bez niej punkt „sprawdzone przez człowieka” zostaje otwarty.
