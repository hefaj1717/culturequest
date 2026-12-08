export interface Partner {
  id: string;
  name: string;
}

/** A reward offered by a partner, priced in tokens. */
export interface RewardListItem {
  id: string;
  title: string;
  tokenCost: number;
  partner: Partner;
  imageUrl: string | null;
  imageBlurhash: string | null;
}
