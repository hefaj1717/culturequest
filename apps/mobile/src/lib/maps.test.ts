import { directionsUrl } from './maps';

const csk = { name: 'Centrum Spotkań Kultur', latitude: 51.2468, longitude: 22.5525 };

describe('directionsUrl', () => {
  it('opens Apple Maps on iOS', () => {
    expect(directionsUrl(csk, 'ios')).toBe(
      'https://maps.apple.com/?daddr=51.2468,22.5525&q=Centrum%20Spotka%C5%84%20Kultur',
    );
  });

  it('uses a geo: link on Android', () => {
    expect(directionsUrl(csk, 'android')).toBe(
      'geo:51.2468,22.5525?q=51.2468,22.5525(Centrum%20Spotka%C5%84%20Kultur)',
    );
  });
});
