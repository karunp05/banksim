import { readFileSync } from 'node:fs';

interface PackageJson {
  name: string;
  version: string;
}

// package.json sits two levels above both src/config and dist/config.
const pkg = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
) as PackageJson;

export const appInfo = {
  service: 'banksim',
  name: 'BankSim – Banking API Simulator',
  version: pkg.version,
  apiVersion: 'v1',
} as const;
