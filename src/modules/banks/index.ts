import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * banks module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const banksModule: FeatureModule = {
  name: 'banks',
  basePath: '/banks',
  status: 'planned',
  description: 'Fictional bank profiles and their simulator settings.',
  createRouter: () => Router(),
};
