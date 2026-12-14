import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { StudentEmailCodeScreen } from './StudentEmailCodeScreen';
import { StudentEmailScreen } from './StudentEmailScreen';
import { UniversityPickerScreen } from './UniversityPickerScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);

const UNIVERSITIES = [
  { id: 'kul', name: 'Katolicki Uniwersytet Lubelski Jana Pawła II', short_name: 'KUL' },
  { id: 'umcs', name: 'Uniwersytet Marii Curie-Skłodowskiej', short_name: 'UMCS' },
];

function rpcAnswers(answers: Record<string, unknown>) {
  mockSupabase.rpc.mockImplementation((name: string) =>
    Promise.resolve({ data: answers[name] ?? null, error: null }),
  );
}

beforeEach(() => {
  resetMockSupabase();
  mockSupabase.tables.universities = { data: UNIVERSITIES, error: null };
});

describe('UniversityPickerScreen', () => {
  it('skips the list when the login e-mail already proves the university', async () => {
    rpcAnswers({
      claim_university_from_login_email: {
        success: true,
        university_id: 'umcs',
        status: 'verified',
      },
    });
    const onDone = jest.fn();
    await renderWithProviders(<UniversityPickerScreen onDone={onDone} />);
    expect(
      await screen.findByText(
        'Uniwersytet Marii Curie-Skłodowskiej – rozpoznaliśmy ją po Twoim adresie e-mail.',
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));
    expect(onDone).toHaveBeenCalledWith('verified');
  });

  it('lets the user search, pick a university or say they do not study', async () => {
    rpcAnswers({
      claim_university_from_login_email: { success: false, error: 'no_match' },
      set_my_university: { success: true, status: 'pending' },
    });
    const onDone = jest.fn();
    await renderWithProviders(<UniversityPickerScreen onDone={onDone} />);
    await fireEvent.changeText(await screen.findByLabelText('Szukaj uczelni'), 'sklodowsk');
    expect(screen.queryByText('Katolicki Uniwersytet Lubelski Jana Pawła II')).toBeNull();
    await fireEvent.press(screen.getByText('Uniwersytet Marii Curie-Skłodowskiej'));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('pending'));
    expect(mockSupabase.rpc).toHaveBeenCalledWith('set_my_university', { p_university_id: 'umcs' });

    await fireEvent.press(screen.getByRole('button', { name: 'Nie studiuję' }));
    await waitFor(() => expect(onDone).toHaveBeenLastCalledWith(null));
  });

  it('says when the search finds nothing', async () => {
    rpcAnswers({ claim_university_from_login_email: { success: false, error: 'no_match' } });
    await renderWithProviders(<UniversityPickerScreen onDone={jest.fn()} />);
    await fireEvent.changeText(await screen.findByLabelText('Szukaj uczelni'), 'Warszawa');
    expect(screen.getByText('Nie mamy uczelni „Warszawa”.')).toBeOnTheScreen();
  });

  it('offers a retry when the list fails to load', async () => {
    rpcAnswers({ claim_university_from_login_email: { success: false, error: 'no_match' } });
    mockSupabase.tables.universities = { data: null, error: new Error('offline') };
    await renderWithProviders(<UniversityPickerScreen onDone={jest.fn()} />);
    expect(await screen.findByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
  });
});

describe('StudentEmailScreen', () => {
  it('sends the code through the Edge Function', async () => {
    mockSupabase.functions.invoke.mockResolvedValue({
      data: { studentEmail: 'jan@umcs.pl' },
      error: null,
    });
    const onCodeSent = jest.fn();
    await renderWithProviders(<StudentEmailScreen onCodeSent={onCodeSent} onSkip={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('E-mail na uczelni'), 'Jan@UMCS.pl');
    await fireEvent.press(screen.getByRole('button', { name: 'Wyślij kod' }));
    await waitFor(() => expect(onCodeSent).toHaveBeenCalledWith('jan@umcs.pl'));
    expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('student-email-code', {
      body: { studentEmail: 'jan@umcs.pl', language: 'pl' },
    });
  });

  it('can be skipped', async () => {
    const onSkip = jest.fn();
    await renderWithProviders(<StudentEmailScreen onCodeSent={jest.fn()} onSkip={onSkip} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pomiń, dodam później' }));
    expect(onSkip).toHaveBeenCalled();
  });
});

describe('StudentEmailCodeScreen', () => {
  it('counts down the tries left in Polish', async () => {
    rpcAnswers({
      verify_student_email_code: { success: false, error: 'invalid_code', attempts_left: 3 },
    });
    await renderWithProviders(
      <StudentEmailCodeScreen studentEmail="jan@umcs.pl" onDone={jest.fn()} onSkip={jest.fn()} />,
    );
    await fireEvent.changeText(screen.getByLabelText('Kod z e-maila'), '111111');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(await screen.findByText('Kod jest nieprawidłowy. Zostały 3 próby.')).toBeOnTheScreen();
  });

  it('finishes when the code is right', async () => {
    rpcAnswers({ verify_student_email_code: { success: true, status: 'verified' } });
    const onDone = jest.fn();
    await renderWithProviders(
      <StudentEmailCodeScreen studentEmail="jan@umcs.pl" onDone={onDone} onSkip={jest.fn()} />,
    );
    await fireEvent.changeText(screen.getByLabelText('Kod z e-maila'), '042137');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });
});
