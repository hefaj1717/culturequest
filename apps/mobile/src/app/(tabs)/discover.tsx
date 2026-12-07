import { useTranslation } from 'react-i18next';

import { TabPlaceholder } from '@/features/shell/components/TabPlaceholder';

export default function DiscoverRoute() {
  const { t } = useTranslation();
  return <TabPlaceholder title={t('discover.title')} message={t('discover.empty')} />;
}
