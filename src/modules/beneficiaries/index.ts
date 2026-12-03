import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * beneficiaries module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const beneficiariesModule: FeatureModule = {
  name: 'beneficiaries',
  basePath: '/beneficiaries',
  status: 'planned',
  description: 'Beneficiary (payee) registration and management.',
  createRouter: () => Router(),
};
