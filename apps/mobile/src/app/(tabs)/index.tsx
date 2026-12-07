import { useTranslation } from 'react-i18next';

import { TabPlaceholder } from '@/features/shell/components/TabPlaceholder';

export default function HomeRoute() {
  const { t } = useTranslation();
  return <TabPlaceholder title={t('home.title')} message={t('home.empty')} />;
}
