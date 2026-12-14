import { toMyProfile, type MyProfileRow } from './api';
import { mockProfileRow } from './mock';

describe('toMyProfile', () => {
  it('maps the get_my_profile() row to camelCase', () => {
    expect(toMyProfile({ ...mockProfileRow, tokens_available: 20 })).toEqual({
      id: 'user-tomek',
      firstName: 'Tomek',
      lastName: 'Wiśniewski',
      avatarUrl: null,
      university: { id: 'pollub', name: 'Politechnika Lubelska' },
      membershipStatus: 'verified',
      totalXp: 1240,
      tokens: 35,
      tokensAvailable: 20,
      level: 3,
      levelXpStart: 750,
      nextLevelXp: 1500,
    });
  });

  it('handles a fresh account without a university or a name yet', () => {
    const row: MyProfileRow = {
      ...mockProfileRow,
      first_name: null,
      university_id: null,
      university_name: null,
      membership_status: null,
    };
    const profile = toMyProfile(row);
    expect(profile.firstName).toBe('');
    expect(profile.university).toBeNull();
    expect(profile.membershipStatus).toBeNull();
  });
});
