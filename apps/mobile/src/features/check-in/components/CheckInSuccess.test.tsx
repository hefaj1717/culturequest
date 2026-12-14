import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { renderWithProviders } from '../../../../test/renderWithProviders';
import type { CheckInSuccess as Result } from '../types';
import { CheckInSuccess } from './CheckInSuccess';

const result: Result = {
  checkInId: 'c1',
  target: { kind: 'event', id: 'a' },
  eventTitle: 'Jam session w foyer',
  venue: { id: 'v1', name: 'Centrum Spotkania Kultur', shortName: 'CSK' },
  xpEarned: 50,
  tokensEarned: 5,
  distanceM: 40,
  completedQuests: [{ id: 'q1', title: 'Szlak bram', xpEarned: 150, tokensEarned: 15 }],
  totalXp: 320,
  tokens: 20,
  level: 3,
  previousLevel: 2,
};

const at = '2026-12-14T18:30:00.000Z';

describe('CheckInSuccess', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the stamp, XP with tokens, the new level and a finished quest', async () => {
    await renderWithProviders(
      <CheckInSuccess result={result} openedFromEventId="a" at={at} onDone={jest.fn()} />,
    );
    expect(
      screen.getByRole('image', { name: 'Pieczątka w paszporcie: Centrum Spotkania Kultur' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('CSK')).toBeOnTheScreen();
    expect(screen.getByText('Check-in zapisany: Jam session w foyer.')).toBeOnTheScreen();
    expect(screen.getByText('+50 XP · +5 żetonów')).toBeOnTheScreen();
    expect(screen.getByText('Nowy poziom: Odkrywca')).toBeOnTheScreen();
    expect(screen.getByText('Quest ukończony: Szlak bram')).toBeOnTheScreen();
  });

  it('uses the right plural for tokens and says nothing about a level without a change', async () => {
    await renderWithProviders(
      <CheckInSuccess
        result={{ ...result, tokensEarned: 2, level: 2, completedQuests: [] }}
        openedFromEventId={null}
        at={at}
        onDone={jest.fn()}
      />,
    );
    expect(screen.getByText('+50 XP · +2 żetony')).toBeOnTheScreen();
    expect(screen.queryByText(/Nowy poziom/)).toBeNull();
  });

  it('vibrates once, when the stamp hits the page', async () => {
    const notify = jest.spyOn(Haptics, 'notificationAsync').mockResolvedValue();
    await renderWithProviders(
      <CheckInSuccess result={result} openedFromEventId="a" at={at} onDone={jest.fn()} />,
    );
    expect(notify).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(430);
    });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
  });

  it('closes with "Gotowe"', async () => {
    const onDone = jest.fn();
    await renderWithProviders(
      <CheckInSuccess result={result} openedFromEventId="a" at={at} onDone={onDone} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Gotowe' }));
    expect(onDone).toHaveBeenCalled();
  });
});
