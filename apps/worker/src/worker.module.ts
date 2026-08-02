import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { createLogger } from '@bug-hunt/observability';

const logger = createLogger('worker-module');

const REDIS_URL = process.env['REDIS_URL'] || 'redis://localhost:6379';

export class WorkerModule {
  private connection: IORedis;
  private workers: Worker[] = [];

  constructor() {
    this.connection = new IORedis(REDIS_URL, {
      maxRetriesPerRequest: null,
    });
  }

  async start(): Promise<void> {
    const emailWorker = new Worker(
      'email',
      async (job) => {
        logger.info('Processing email job', { jobId: job.id, type: job.name });
        // Email processing will be implemented in Phase 3
      },
      { connection: this.connection, concurrency: 5 },
    );

    const publicationWorker = new Worker(
      'publication',
      async (job) => {
        logger.info('Processing publication job', { jobId: job.id, type: job.name });
        // Publication scheduling will be implemented in Phase 4
      },
      { connection: this.connection, concurrency: 1 },
    );

    const badgeWorker = new Worker(
      'badges',
      async (job) => {
        logger.info('Processing badge job', { jobId: job.id, type: job.name });
        // Badge awarding will be implemented in Phase 4
      },
      { connection: this.connection, concurrency: 3 },
    );

    for (const worker of [emailWorker, publicationWorker, badgeWorker]) {
      worker.on('failed', (job, err) => {
        logger.error('Job failed', { jobId: job?.id, queue: job?.queueName }, err);
      });
      worker.on('completed', (job) => {
        logger.info('Job completed', { jobId: job.id, queue: job.queueName });
      });
    }

    this.workers = [emailWorker, publicationWorker, badgeWorker];
  }

  async close(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.close()));
    await this.connection.quit();
    logger.info('Worker module shut down');
  }
}
