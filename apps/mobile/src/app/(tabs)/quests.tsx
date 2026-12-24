import { useTranslation } from 'react-i18next';

import { TabPlaceholder } from '@/features/shell/components/TabPlaceholder';

export default function QuestsRoute() {
  const { t } = useTranslation();
  return (
    <TabPlaceholder
      title={t('quests.title')}
      status={t('quests.comingSoon')}
      message={t('quests.empty')}
    />
  );
}
