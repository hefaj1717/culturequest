import { useTheme } from '@/theme';
import { Image } from '@/ui';

import type { EventListItem } from '../types';

/** 72×72 photo for list rows; the venue name on a calm plate when there is no photo. */
export function EventThumbnail({ event }: { event: EventListItem }) {
  const { sizes } = useTheme();
  return (
    <Image
      uri={event.image_url}
      blurhash={event.image_blurhash}
      placeName={event.venue.name}
      accessibilityLabel={event.title}
      aspectRatio={1}
      compact
      style={{ width: sizes.thumbnail }}
    />
  );
}
