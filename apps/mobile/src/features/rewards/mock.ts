import type { RewardRow } from './api';

// Partner names are placeholders until real cafés sign up. One reward per state the screen shows.
const kawiarnia = {
  partner_id: 'partner-pod-brama',
  partner_name: 'Kawiarnia Pod Bramą',
  partner_address: 'ul. Przykładowa 1 (adres testowy)',
};
const ksiegarnia = {
  partner_id: 'partner-na-grodzkiej',
  partner_name: 'Księgarnia-kawiarnia Na Grodzkiej',
  partner_address: null,
};
const bistro = {
  partner_id: 'partner-kampus',
  partner_name: 'Bistro Kampus',
  partner_address: null,
};

const base = {
  description: null,
  image_url: null,
  image_blurhash: null,
  available_from: null,
  available_until: null,
  available_days: null,
  available_start_time: null,
  available_end_time: null,
  redeem_cooldown_days: 7,
  open_now: true,
  stock_left: null,
  cooldown_until: null,
  active_redemption_id: null,
  active_expires_at: null,
} satisfies Partial<RewardRow>;

export const mockRewardRows: RewardRow[] = [
  {
    ...base,
    ...kawiarnia,
    id: 'reward-espresso',
    title: 'Espresso albo herbata',
    description: 'Na miejscu albo na wynos.',
    token_cost: 20,
    stock_left: 12,
  },
  {
    ...base,
    ...ksiegarnia,
    id: 'reward-ciasto',
    title: 'Kawałek sernika do kawy',
    token_cost: 30,
  },
  {
    ...base,
    ...bistro,
    id: 'reward-lunch',
    title: 'Zupa dnia',
    token_cost: 50,
    available_days: [1, 2, 3, 4, 5],
    available_start_time: '12:00:00',
    available_end_time: '16:00:00',
  },
  {
    ...base,
    ...kawiarnia,
    id: 'reward-bilet',
    title: 'Kawa i ciasto dla dwóch osób',
    token_cost: 80,
  },
];
