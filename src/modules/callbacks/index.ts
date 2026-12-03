import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * callbacks module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const callbacksModule: FeatureModule = {
  name: 'callbacks',
  basePath: '/callbacks',
  status: 'planned',
  description: 'Callback (webhook) registration and simulated delivery.',
  createRouter: () => Router(),
};
