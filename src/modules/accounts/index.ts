import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * accounts module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const accountsModule: FeatureModule = {
  name: 'accounts',
  basePath: '/accounts',
  status: 'planned',
  description: 'Account information and balances.',
  createRouter: () => Router(),
};
