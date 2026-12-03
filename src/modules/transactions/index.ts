import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * transactions module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const transactionsModule: FeatureModule = {
  name: 'transactions',
  basePath: '/transactions',
  status: 'planned',
  description: 'Transaction history and account statements.',
  createRouter: () => Router(),
};
