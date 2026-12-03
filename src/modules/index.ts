import type { FeatureModule } from '../common/module.js';
import { accountsModule } from './accounts/index.js';
import { authModule } from './auth/index.js';
import { banksModule } from './banks/index.js';
import { beneficiariesModule } from './beneficiaries/index.js';
import { bulkPaymentsModule } from './bulk-payments/index.js';
import { callbacksModule } from './callbacks/index.js';
import { paymentsModule } from './payments/index.js';
import { simulatorModule } from './simulator/index.js';
import { transactionsModule } from './transactions/index.js';

/** Registry of feature modules. Order here is the order they are mounted and listed. */
export const featureModules: readonly FeatureModule[] = [
  authModule,
  banksModule,
  accountsModule,
  beneficiariesModule,
  paymentsModule,
  bulkPaymentsModule,
  transactionsModule,
  simulatorModule,
  callbacksModule,
];
