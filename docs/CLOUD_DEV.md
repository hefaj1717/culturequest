# Projekt `culturequest-dev` w chmurze – krok po kroku

Projekt dev służy do testów w terenie i do buildów „preview”. **Nie jest produkcją**: ma testowy
klucz CAPTCHA i konta testowe z danymi z tego repo. Produkcję zakładamy osobno, później.

Zasady na cały czas:

- `service_role` i hasło do bazy **nigdy w repo** ani w plikach `apps/mobile/.env*`. Tylko w
  menedżerze haseł i na chwilę w zmiennej środowiskowej terminala.
- Zmiany w bazie tylko migracjami (`supabase db push`), nigdy ręcznie w panelu.
- `seed.sql` (zmyślone wydarzenia, kawiarnia, ranking) **nie trafia** do chmury. Do chmury idzie
  tylko `supabase/seeds/cloud_dev.sql` (uczelnie, prawdziwe miejsca, 3 konta testowe) i, przed
  testem w terenie, `supabase/seeds/field_test_event.sql`.

Potrzebne: Supabase CLI (`supabase --version`, mamy 2.109), Docker (do `psql` w kontenerze),
konto w supabase.com.

---

## 1. Załóż projekt (panel supabase.com)

1. **New project** → organizacja: Twoja → **Name:** `culturequest-dev`.
2. **Region:** Central EU (Frankfurt) – `eu-central-1`.
3. **Database password:** wygeneruj w panelu (przycisk „Generate”) i od razu zapisz w menedżerze
   haseł jako „culturequest-dev – baza”. Będzie potrzebne w krokach 3 i 7.
4. Poczekaj, aż projekt wstanie (ok. 2 min).
5. Zapisz **Project ref** – fragment adresu panelu `supabase.com/dashboard/project/<ref>`
   (20 małych liter).

## 2. Zaloguj CLI

```
supabase login
```

Otworzy przeglądarkę. Token zostaje w pęku kluczy systemu, nie w repo.

## 3. Połącz repo z projektem

W katalogu głównym repo:

```
supabase link --project-ref <ref>
```

Zapyta o hasło do bazy (z kroku 1). Powiązanie zapisuje się w `supabase/.temp/` (ignorowane przez
git).

## 4. Migracje

Najpierw podgląd, potem zapis:

```
supabase db push --dry-run
supabase db push
```

Powinny wejść `0001_baseline` … `0004_check_in_summary`. **Bez** `--include-seed`.
Sprawdzenie: `supabase migration list` – kolumny Local i Remote mają te same numery.

## 5. Ustawienia Auth i API z `config.toml`

```
supabase config push
```

CLI pokaże różnice i zapyta o potwierdzenie. Ostrzeżenia o nieustawionych `env(SUPABASE_AUTH_EXTERNAL_…)`
dotyczą wyłączonych logowań Apple i Google – na razie je pomiń. Przenosi m.in.: kody 6 cyfr (`otp_length`),
hasło min. 10 znaków, szablony maili z kodem (`supabase/templates/`), CAPTCHA Turnstile, limity,
wystawione schematy API.

Potem sprawdź w panelu:

1. **Project Settings → Data API → Exposed schemas:** tylko `public` i `graphql_public`.
   **Nie** `private` (tam są funkcje wewnętrzne check-inu).
2. **Authentication → Attack Protection → CAPTCHA:** włączona, dostawca Turnstile, sekret
   `1x0000000000000000000000000000000AA`. To testowy sekret Cloudflare (przepuszcza zawsze), na
   dev jest celowo: aplikacja w trybie deweloperskim używa testowego klucza witryny. **Na produkcji
   prawdziwy sekret** (`docs/PLAN.md`, etap 3).
3. **Authentication → Sign In / Providers → Email:** „Confirm email” włączone.

## 6. Edge Functions

```
supabase functions deploy places-search
supabase functions deploy student-email-code
```

Sekrety (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) chmura daje funkcjom
sama – nie ustawiaj ich. Ustawiasz tylko klucz Google Places, jeśli go masz (ograniczony w Google
Cloud do Places API (New)):

```
supabase secrets set GOOGLE_PLACES_API_KEY=<klucz>
supabase secrets list
```

Poczta: `student-email-code` w chmurze odpowiada `mail_not_configured`, dopóki nie wybierzemy
dostawcy (etap 3). Wbudowany SMTP Supabase wysyła maile (np. kod przy rejestracji) **tylko do
członków Twojej organizacji w Supabase** i ma niski limit na godzinę. Dlatego do testów służą
gotowe, potwierdzone konta z kroku 7.

## 7. Dane testowe (uczelnie, miejsca, 3 konta)

Adres bazy weź z panelu: **Connect → Connection string → Session pooler** (port 5432, działa po
IPv4). Wpisz go do zmiennej w terminalu, **bez zapisywania w pliku**:

```
read -s CQ_DEV_DB_URL        # wklej: postgresql://postgres.<ref>:<hasło>@aws-…pooler.supabase.com:5432/postgres
export CQ_DEV_DB_URL
read -s CQ_TEST_PASSWORD     # hasło dla kont testowych: min. 10 znaków, inne niż lokalne
export CQ_TEST_PASSWORD
```

Uruchom skrypt (psql z kontenera, nie trzeba instalować):

```
docker run --rm -i -e CQ_DEV_DB_URL -e CQ_TEST_PASSWORD postgres:17-alpine \
  sh -c 'psql "$CQ_DEV_DB_URL"' < supabase/seeds/cloud_dev.sql
```

Tworzy (i przy kolejnym uruchomieniu poprawia, niczego nie dubluje):

- uczelnie UMCS, KUL, Politechnika Lubelska z domenami e-mail,
- 2 instytucje (CSK, Brama Grodzka – Teatr NN) i 10 prawdziwych miejsc w Lublinie ze
  współrzędnymi wejść z OpenStreetMap (te same co w `seed.sql`),
- konta z potwierdzonym e-mailem i skończonym onboardingiem:
  - `student@culturequest.test` – student, UMCS (zweryfikowany),
  - `organizer@culturequest.test` – organizator CSK (pokazuje kody QR),
  - `admin@culturequest.test` – admin.

Hasło wszystkich trzech: to z `CQ_TEST_PASSWORD`. Zapisz je w menedżerze haseł.

## 8. Wydarzenie na test w terenie

Tym samym kontenerem, np. CSK na 3 godziny:

```
docker run --rm -i -e CQ_DEV_DB_URL postgres:17-alpine \
  sh -c 'psql "$CQ_DEV_DB_URL" -v venue=CSK -v hours=3' \
  < supabase/seeds/field_test_event.sql
```

Albo dowolny punkt: `-v name='…' -v lat=… -v lng=…` zamiast `-v venue=…`. Skrypt wypisze id
wydarzenia i przypomni, żeby na ekranie z kodem wybrać **wydarzenie**, nie miejsce.

## 9. Aplikacja na telefonie przeciw chmurze

1. W panelu: **Project Settings → API Keys** – skopiuj URL projektu i klucz **anon**
   (publiczny z założenia).
2. Utwórz `apps/mobile/.env.cloud` (ignorowany przez git):

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon>
   EXPO_PUBLIC_SENTRY_DSN=
   # Pusty = testowy klucz Turnstile (pasuje do testowego sekretu z kroku 5).
   EXPO_PUBLIC_TURNSTILE_SITE_KEY=
   EXPO_PUBLIC_AUTH_APPLE=false
   EXPO_PUBLIC_AUTH_GOOGLE=false
   ```

3. Przełączanie (Expo czyta `.env.local` przed `.env`):

   ```
   pnpm --filter mobile env:cloud     # kopiuje .env.cloud → .env.local
   pnpm --filter mobile start --clear
   ...
   pnpm --filter mobile env:local     # usuwa .env.local, wraca do lokalnego Supabase
   pnpm --filter mobile start --clear
   ```

   `--clear` jest potrzebne: wartości `EXPO_PUBLIC_*` są wklejane do paczki przy budowaniu.
   Po przełączeniu wyloguj się w aplikacji (sesja z innego projektu nie zadziała).

4. Kod QR na laptopie przeciw chmurze:

   ```
   pnpm qr:test -- --env apps/mobile/.env.cloud
   ```

## 10. Sprawdzenie

1. Testy bazy na projekcie dev (każdy plik w transakcji wycofywanej na końcu, nic nie zostaje):

   ```
   supabase test db --linked
   ```

2. Na telefonie (Expo Go, `env:cloud`): logowanie `student@culturequest.test` → Odkrywaj pokazuje
   wydarzenie z kroku 8 → „Zrób check-in” → kod z `qr:test` (organizer) → pieczątka i
   „+50 XP · +5 żetonów”.
3. Profil → Kod QR do testów → dziennik prób: jeden wpis na skan.

## Co dalej (nie teraz)

- Dostawca poczty dla `student-email-code` i własny SMTP w Auth (etap 3).
- Migracje na dev z GitHub Actions zamiast ręcznego `db push` (`docs/PLAN.md` → „Wydawanie”).
- Projekt produkcyjny: prawdziwy sekret Turnstile, bez kont testowych, kopie zapasowe.
