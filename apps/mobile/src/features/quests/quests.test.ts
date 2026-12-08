import { toQuestListItem } from './api';
import { pickHomeQuest } from './hooks';
import { mockQuestRows } from './mock';

const mockQuests = mockQuestRows.map(toQuestListItem);

describe('pickHomeQuest', () => {
  it('prefers the quest in progress', () => {
    expect(pickHomeQuest(mockQuests)).toEqual({ quest: mockQuests[0], suggested: false });
  });

  it('suggests an available quest when none is in progress', () => {
    const available = mockQuests.filter((quest) => quest.status === 'available');
    expect(pickHomeQuest(available)?.suggested).toBe(true);
  });

  it('returns null when there is nothing to show', () => {
    expect(pickHomeQuest([])).toBeNull();
  });
});
