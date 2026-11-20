// src/workers/consumers/ledger-rebuild.consumer.js
// Cron-driven (not event-driven) consumer: rebuilds the cash_transactions
// ledger from source-of-truth data. Scheduled nightly by
// src/workers/schedulers.js; can also be triggered manually by adding a
// one-off job to the same queue.
import { rebuildCashLedger } from '@src/services/ledger/ledgerRebuild.service.js';
import { Logger } from '@src/utils/logger.js';

class LedgerRebuildConsumer {
  constructor() {
    this.name = 'ledger-rebuild';
  }

  async process(job) {
    Logger.info('Ledger rebuild job arrived', {
      worker: this.name,
      jobId: job.id,
      attemptsMade: job.attemptsMade
    });

    const result = await rebuildCashLedger();

    Logger.info('Ledger rebuild job completed', {
      worker: this.name,
      jobId: job.id,
      result
    });

    return result;
  }
}

export const ledgerRebuildConsumer = new LedgerRebuildConsumer();
