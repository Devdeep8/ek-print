// src/workers/schedulers.js
// Cron definitions for BullMQ repeatable jobs. Imported by
// src/workers/index.js, which registers them on boot.
//
// IMPORTANT: when changing a pattern or jobId, remove the old repeatable
// first (upsert semantics don't apply — a new pattern creates a SECOND
// schedule alongside the old one).
import { Queue } from 'bullmq';
import config from '@configs/app.config.js';
import { Logger } from '@src/utils/logger.js';
import { QUEUES } from '@src/events/event.registry.js';

const connection = {
  host: config.get('redis.host'),
  port: Number(config.get('redis.port')),
  password: config.get('redis.password') || undefined,
  maxRetriesPerRequest: null
};

/** Each entry: stable jobId + cron pattern (business timezone) */
export const SCHEDULES = [
  {
    queue: QUEUES.LEDGER_REBUILD,
    jobId: 'ledger-rebuild-nightly',
    // 02:00 IST — after the business day closes, before the morning shift
    pattern: '0 2 * * *',
    tz: 'Asia/Kolkata'
  }
];

export const registerSchedulers = async () => {
  for (const schedule of SCHEDULES) {
    const queue = new Queue(schedule.queue, { connection });

    // Heal pattern drift: drop any repeatable with this jobId that doesn't
    // match the current pattern, so editing the cron replaces (not duplicates).
    const existing = await queue.getRepeatableJobs();
    for (const job of existing) {
      if (job.id === schedule.jobId && job.pattern !== schedule.pattern) {
        await queue.removeRepeatable(job.pattern, { tz: job.tz, jobId: job.id });
        Logger.info('Removed stale repeatable schedule', {
          queue: schedule.queue, jobId: job.id, oldPattern: job.pattern
        });
      }
    }

    await queue.add(
      'ledger.rebuild',
      { reason: 'nightly-cron' },
      {
        repeat: { pattern: schedule.pattern, tz: schedule.tz },
        jobId: schedule.jobId,
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 50 }
      }
    );

    Logger.info('Repeatable schedule registered', {
      queue: schedule.queue,
      jobId: schedule.jobId,
      pattern: schedule.pattern,
      tz: schedule.tz
    });
    await queue.close();
  }
};
