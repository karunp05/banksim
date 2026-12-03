import type { Router } from 'express';
import type { AppConfig } from '../config/env.js';
import type { PrismaClient } from '../database/prisma.js';

/** Shared dependencies handed to every module when its router is built. */
export interface ModuleContext {
  prisma: PrismaClient;
  config: AppConfig;
}

/**
 * Contract every feature module exports from its index.ts.
 *
 * - `status: 'planned'`  → listed by GET /api/v1 but NOT mounted (no fake endpoints).
 * - `status: 'implemented'` → `createRouter(context)` is mounted at /api/v1{basePath}.
 */
export interface FeatureModule {
  name: string;
  basePath: `/${string}`;
  status: 'planned' | 'implemented';
  description: string;
  createRouter: (context: ModuleContext) => Router;
}
