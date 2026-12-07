# CultureQuest

Aplikacja mobilna, która zamienia udział w kulturze miasta w grę. Studenci chodzą na wydarzenia,
robią check-in kodem QR, zbierają XP i pieczątki w paszporcie, odbierają nagrody w kawiarniach
partnerskich, a uczelnie rywalizują w rankingu. Pilot: Lublin.

- Zasady pracy, design i bezpieczeństwo: [`CLAUDE.md`](CLAUDE.md)
- Plan, ekrany i etapy: [`docs/PLAN.md`](docs/PLAN.md)

## Struktura

```
apps/mobile         aplikacja Expo (Expo Router, TypeScript strict)
packages/i18n       tłumaczenia PL/EN
packages/validation schematy zod (od etapu 3)
packages/db-types   typy generowane z bazy (od etapu 2)
supabase/           konfiguracja, migracje, testy pgTAP
```

## Start

Wymagania: Node 26 (`.nvmrc`), pnpm 12, Docker (dla Supabase), konto Expo.

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env   # uzupełnij wartości
pnpm --filter mobile start
```

Aplikacja używa natywnych modułów spoza Expo Go, więc na telefonie potrzebny jest build deweloperski:
`eas build --profile development` (raz), potem `pnpm --filter mobile start`.
Galeria komponentów w obu motywach: zakładka Profil → „Komponenty (tryb deweloperski)”.

## Sprawdzanie

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm security:secrets   # przed commitem
```
