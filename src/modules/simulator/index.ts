import { Router } from 'express';
import type { FeatureModule } from '../../common/module.js';

/**
 * simulator module – PLANNED, not implemented.
 * See ./README.md for the planned endpoints and how to implement this module.
 */

export const simulatorModule: FeatureModule = {
  name: 'simulator',
  basePath: '/simulator',
  status: 'planned',
  description: 'Configurable failure scenarios (timeouts, declines, 5xx, latency).',
  createRouter: () => Router(),
};
