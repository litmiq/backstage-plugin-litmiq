import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { EntityCardBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { isLitmiqAvailable } from './api.js';

/** Adds the Litmiq card to entities that have the litmiq.com/repo annotation. */
export const entityLitmiqCard = EntityCardBlueprint.make({
  name: 'grade',
  params: {
    filter: isLitmiqAvailable,
    loader: () => import('./LitmiqCard.js').then(m => <m.EntityLitmiqCard />),
  },
});

export default createFrontendPlugin({ pluginId: 'litmiq', extensions: [entityLitmiqCard] });
