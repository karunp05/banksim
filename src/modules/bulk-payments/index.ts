import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * bulk-payments module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const bulkPaymentsModule: FeatureModule = {
  name: 'bulk-payments',
  basePath: '/bulk-payments',
  status: 'planned',
  description: 'Bulk payment batch submission and per-item processing.',
  createRouter: () => Router(),
};
