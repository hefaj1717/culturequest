import type { RewardListItem } from './types';

// Partner names are placeholders until real cafés sign up.
const kawiarnia = { id: 'partner-pod-brama', name: 'Kawiarnia Pod Bramą' };
const ksiegarnia = { id: 'partner-na-grodzkiej', name: 'Księgarnia-kawiarnia Na Grodzkiej' };
const bistro = { id: 'partner-kampus', name: 'Bistro Kampus' };

export const mockRewards: RewardListItem[] = [
  {
    id: 'reward-espresso',
    title: 'Espresso albo herbata',
    token_cost: 20,
    partner: kawiarnia,
    image_url: null,
    image_blurhash: null,
  },
  {
    id: 'reward-ciasto',
    title: 'Kawałek sernika do kawy',
    token_cost: 30,
    partner: ksiegarnia,
    image_url: null,
    image_blurhash: null,
  },
  {
    id: 'reward-lunch',
    title: 'Zupa dnia',
    token_cost: 50,
    partner: bistro,
    image_url: null,
    image_blurhash: null,
  },
  {
    id: 'reward-bilet',
    title: 'Kawa i ciasto dla dwóch osób',
    token_cost: 80,
    partner: kawiarnia,
    image_url: null,
    image_blurhash: null,
  },
];
