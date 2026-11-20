// scripts/rebuild-ledger.js
// Manual one-off trigger for the cash-ledger rebuild (same logic as the
// nightly cron). Run inside the admin-backend container:
//   npm run ledger:rebuild
import { rebuildCashLedger } from '@src/services/ledger/ledgerRebuild.service.js';
import db from '@src/db/models/index.js';
import { Logger } from '@src/utils/logger.js';

try {
  const result = await rebuildCashLedger();
  // eslint-disable-next-line no-console
  console.log('Ledger rebuild OK:', JSON.stringify(result, null, 2));
} catch (error) {
  Logger.error('Ledger rebuild failed', { error: error.message });
  // eslint-disable-next-line no-console
  console.error('Ledger rebuild FAILED:', error.message);
  process.exitCode = 1;
} finally {
  await db.sequelize.close();
}
