import { toUniversity } from './api';
import { filterUniversities, searchable, universityErrorKey } from './logic';

const LIST = [
  toUniversity({ id: 'umcs', name: 'Uniwersytet Marii Curie-Skłodowskiej', short_name: 'UMCS' }),
  toUniversity({
    id: 'kul',
    name: 'Katolicki Uniwersytet Lubelski Jana Pawła II',
    short_name: 'KUL',
  }),
  toUniversity({ id: 'pollub', name: 'Politechnika Lubelska', short_name: 'Politechnika' }),
];

describe('toUniversity', () => {
  it('maps the row to camelCase', () => {
    expect(LIST[2]).toEqual({
      id: 'pollub',
      name: 'Politechnika Lubelska',
      shortName: 'Politechnika',
    });
  });
});

describe('filterUniversities', () => {
  it('finds by name without Polish characters', () => {
    expect(searchable('Skłodowskiej')).toBe('sklodowskiej');
    expect(filterUniversities(LIST, 'sklodowsk').map((u) => u.id)).toEqual(['umcs']);
    expect(filterUniversities(LIST, 'pawla').map((u) => u.id)).toEqual(['kul']);
  });

  it('finds by short name and ignores case and spaces', () => {
    expect(filterUniversities(LIST, '  kul ').map((u) => u.id)).toEqual(['kul']);
  });

  it('returns everything for an empty query and nothing for a miss', () => {
    expect(filterUniversities(LIST, '')).toHaveLength(3);
    expect(filterUniversities(LIST, 'Warszawa')).toEqual([]);
  });
});

describe('universityErrorKey', () => {
  it('maps server reasons to translation keys', () => {
    expect(universityErrorKey('email_taken')).toBe('emailTaken');
    expect(universityErrorKey('mail_not_configured')).toBe('mailFailed');
    expect(universityErrorKey('too_many_attempts')).toBe('tooManyAttempts');
    expect(universityErrorKey('whatever')).toBe('generic');
    expect(universityErrorKey(null)).toBe('generic');
  });
});
