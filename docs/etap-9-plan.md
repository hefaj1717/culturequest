# Etap 9 – Panel webowy: plan

Gałąź proponowana: `feat/etap-9-panel`. Źródło zakresu: `docs/PLAN.md` → „Etap 9. Panel webowy” i „Panel webowy
(osobna aplikacja)”, plus uwagi z etapu 7 (`docs/etap-7-raport.md`). Plan bez kodu, do zatwierdzenia przed startem.

Odbiór z PLAN.md: osoba spoza projektu (np. znajomy z CSK) dodaje wydarzenie bez instrukcji w mniej niż 10 minut.

## 1. Co już jest

**Baza (0001–0006):**
- Role w `user_roles` (`student`, `organizer`, `partner`, `admin`), członkostwo w `organization_members`.
  Pomocnicze `private.has_role`, `private.is_org_member`, `private.can_manage_org_path` (Storage).
- Treści moderowane (`events`, `quests`, `rewards`): polityki INSERT/UPDATE/DELETE dla członków organizacji i admina.
  Trigger `private.enforce_content_review` wymusza `pending` przy wysłaniu, ustawia `created_by`, nadpisuje
  XP i żetony wydarzenia, a `reviewed_by/at` ustawia tylko admin. `write_audit` zapisuje zmiany statusu.
- Rotujący QR: `get_event_qr_payload`, `get_venue_qr_payload` (organizator i admin).
- Potwierdzanie odbioru: `redeem_reward_confirm` (rola partnera + członkostwo w organizacji nagrody, limit prób).
- Storage: buckety `event-images`, `quest-images`, `reward-images` pod `{organization_id}/…`, `avatars` pod
  `{user_id}/…`, limit 5 MB, JPEG/PNG/WebP.
- `audit_log` (odczyt: admin).

**Narzędzia tymczasowe w aplikacji mobilnej (do zastąpienia panelem):**
- `pnpm qr:test` (rotujący QR na laptopie) i `dev/qr` w aplikacji (tylko `__DEV__`).
- `partner/confirm` – ekran potwierdzania 6 cyfr dla roli partnera (etap 7).

**Nie ma:** katalogu `apps/panel`. Żadnego Next.js, żadnej konfiguracji MFA.

## 2. Czego brakuje

1. `apps/panel` (Next.js App Router, TypeScript strict, ten sam ESLint/Prettier, `packages/db-types`,
   `packages/validation`, `packages/i18n`).
2. Logowanie e-mail + hasło z **MFA (TOTP)** dla kont pracowników; sesja w ciasteczkach HTTP-only
   (`@supabase/ssr` – nowa zależność, pytanie 1).
3. Organizator: pulpit z frekwencją, lista wydarzeń ze statusami, formularz z podglądem karty i uploadem zdjęcia,
   „Ekran wejścia” z rotującym QR na pełnym ekranie, kreator questu (miejsca na mapie, kolejność, nagroda),
   komunikaty do obserwujących.
4. Partner: lista nagród (dodawanie, wycofanie, stan magazynu, okno dostępności), „Potwierdź odbiór” (6 cyfr
   i skaner z kamery laptopa), statystyka odbiorów.
5. Admin: kolejka akceptacji z porównaniem zmian, użytkownicy i role, uczelnie i domeny e-mail, dziennik zdarzeń.
6. Statystyki zbiorcze z progiem 10 osób (mniejsze grupy ukryte), liczone w bazie.

## 3. Problemy w bazie (do naprawy w migracji na początku etapu)

- **Kolumny recenzji w `events` i `quests` są czytelne dla każdego zalogowanego** (`rejection_reason`, `reviewed_by`,
  `created_by` – sprawdzone w etapie 7 przez `information_schema.column_privileges`). `created_by` ujawnia uuid
  pracownika organizatora. Proponuję to samo co 0005 zrobiła dla `rewards`: grant kolumnowy bez tych kolumn
  + RPC dla panelu (`org_events_for_review`, `my_org_events`), z testem pgTAP.
- **Odczyt pól recenzji nagród** jest od 0005 zamknięty dla wszystkich, także partnera i admina. Panel potrzebuje
  RPC `my_org_rewards()` (partner: powód odrzucenia własnych nagród) i `review_queue()` (admin).
- **Brak RPC moderacji:** zatwierdzanie i odrzucanie dziś działa przez UPDATE z triggerem. Rekomendacja: jawne RPC
  `review_content(kind, id, decision, reason)` (admin, audyt, walidacja powodu), polityka UPDATE statusu tylko przez nie.
- **Statystyki po usunięciu konta (0006) spadają wstecz** – kasowane są check-iny i odbiory użytkownika. Jeśli
  historia ma przetrwać: tabele liczników zbiorczych (`daily_event_stats`, `daily_reward_stats`) zapisywane
  w chwili zdarzenia, bez user_id. Próg 10 osób przy odczycie.
- **Konta pracowników nie mogą się same usunąć** (0006 zwraca `staff_account`). Panel admina potrzebuje procedury:
  odebranie ról, przepięcie albo usunięcie treści, potem usunięcie konta (RPC admina z audytem).
- **MFA:** RLS nie sprawdza dziś poziomu `aal`. Rekomendacja: dla akcji pracowniczych wymagać
  `auth.jwt() ->> 'aal' = 'aal2'` (w RPC i politykach zapisu), z pgTAP na odrzucenie przy `aal1`.
- **Zaproszenia do organizacji:** dodawać członków może tylko admin (polityka). Do decyzji, czy organizator zaprasza
  własny zespół (pytanie 4).

## 4. Ekrany panelu

| Obszar | Ekran | Najważniejsze |
| --- | --- | --- |
| Wspólne | Logowanie, MFA (konfiguracja i kod), wybór organizacji | błędy po polsku, blokada po 5 próbach (Supabase) |
| Organizator | Pulpit | frekwencja tygodnia, najbliższe wydarzenia, statusy do poprawy |
| Organizator | Wydarzenia: lista, formularz, podgląd karty | statusy szkic / do akceptacji / opublikowane / odrzucone z powodem; upload zdjęcia z usuwaniem EXIF |
| Organizator | Ekran wejścia | pełny ekran, rotujący QR co 30 s, licznik check-inów (zbiorczo) |
| Organizator | Kreator questu | mapa z miejscami, kolejność, nagroda |
| Organizator | Komunikaty | do obserwujących, z limitem (zależne od push z etapu 8) |
| Partner | Nagrody | lista, formularz, stan magazynu, wycofanie |
| Partner | Potwierdź odbiór | 6 cyfr (jak w aplikacji), skaner z kamery, nazwa nagrody dużym tekstem, „Następny kod” |
| Partner | Statystyki | odbiory per nagroda i dzień, grupy < 10 ukryte |
| Admin | Kolejka akceptacji | porównanie zmian, zatwierdź / odrzuć z powodem |
| Admin | Użytkownicy i role, Uczelnie, Dziennik | wyszukiwanie, nadawanie ról z audytem |

Wygląd: te same tokeny co aplikacja (kolory, fonty), ale układ desktopowy. Bez kart w kartach, jeden wypełniony
przycisk na widok.

## 5. Zadania w kolejności

1. **Migracja bezpieczeństwa:** granty kolumnowe `events/quests`, RPC panelu do odczytu treści własnej organizacji
   i kolejki admina, `review_content`, wymóg `aal2` dla akcji pracowniczych. pgTAP: student nie czyta kolumn
   recenzji, partner widzi powód odrzucenia tylko własnych nagród, `aal1` odrzucone.
2. **Szkielet `apps/panel`:** Next.js, workspace, lint/typecheck/test w CI, `@supabase/ssr` (po zgodzie), middleware
   z sesją, i18n PL/EN z `packages/i18n` (osobna przestrzeń nazw `panel`).
3. **Logowanie + MFA + wybór organizacji;** strony chronione rolą z `user_roles` (serwer), nigdy z metadanych.
4. **Partner – potwierdzanie odbioru** (najprostsze, zastępuje `partner/confirm` w aplikacji), potem lista nagród
   i formularz. Po wdrożeniu: decyzja o usunięciu ekranu z aplikacji (pytanie 5).
5. **Organizator – wydarzenia** (lista, formularz z walidacją z `packages/validation`, upload, podgląd karty).
   Odbiór: test z osobą spoza projektu (< 10 min).
6. **Organizator – ekran wejścia z QR** (zastępuje `pnpm qr:test`).
7. **Admin – kolejka akceptacji, role, uczelnie, dziennik.**
8. **Statystyki zbiorcze** (liczniki dzienne + RPC z progiem 10; pgTAP na próg i brak user_id).
9. **Kreator questu** (zależny od etapu 6 – questy są dziś „wkrótce”; jeśli etap 6 nie ruszył, przenieść).
10. **Komunikaty do obserwujących** (zależne od push z etapu 8).
11. **Procedura usuwania kont pracowników** (RPC admina, audyt) i komunikat w aplikacji z adresem kontaktowym.

## 6. Pytania (z rekomendacją)

1. **Nowe zależności panelu** (`next`, `@supabase/ssr`, ewentualnie biblioteka komponentów). Rekomendacja: `next`
   + `@supabase/ssr` + własne komponenty na tokenach (bez biblioteki UI), żeby wygląd był spójny z aplikacją.
2. **Hosting panelu.** Rekomendacja: Vercel (podgląd dla każdej gałęzi, darmowy plan wystarczy na pilota);
   klucz `service_role` nigdy w kodzie klienckim – akcje uprzywilejowane tylko przez RPC z RLS.
3. **MFA obowiązkowe dla wszystkich ról pracowniczych?** Rekomendacja: tak dla admina i partnera (żetony = pieniądze
   partnera), dla organizatora od razu też – koszt jest mały.
4. **Czy organizator zaprasza własny zespół?** Rekomendacja: na pilota nie – członków dodaje admin (mniej
   powierzchni ataku); zaproszenia w kolejnej wersji.
5. **Co z ekranem partnera w aplikacji mobilnej po starcie panelu?** Rekomendacja: zostawić (barista ma telefon pod
   ręką, laptop nie zawsze), ale dodać do niego skaner QR z `ScannerView`.
6. **Statystyki wstecz po usuniętych kontach?** Rekomendacja: liczniki zbiorcze od teraz, bez odtwarzania historii.
