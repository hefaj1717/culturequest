/** Row of the planned `rewards` table joined with the partner. */
export interface RewardListItem {
  id: string;
  title: string;
  token_cost: number;
  partner: { id: string; name: string };
  image_url: string | null;
  image_blurhash: string | null;
}
