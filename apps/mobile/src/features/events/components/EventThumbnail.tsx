import { useTheme } from '@/theme';
import { Image } from '@/ui';

import type { EventListItem } from '../types';

/** 72×72 photo for list rows; the venue name on a calm plate when there is no photo. */
export function EventThumbnail({ event }: { event: EventListItem }) {
  const { sizes } = useTheme();
  return (
    <Image
      uri={event.imageUrl}
      blurhash={event.imageBlurhash}
      placeName={event.venue.name}
      accessibilityLabel={event.title}
      aspectRatio={1}
      compact
      style={{ width: sizes.thumbnail }}
    />
  );
}
