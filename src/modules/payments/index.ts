import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * payments module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const paymentsModule: FeatureModule = {
  name: 'payments',
  basePath: '/payments',
  status: 'planned',
  description: 'Individual payment initiation, OTP verification and status tracking.',
  createRouter: () => Router(),
};
