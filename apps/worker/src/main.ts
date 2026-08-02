import { createLogger } from '@bug-hunt/observability';
import { WorkerModule } from './worker.module.js';

const logger = createLogger('worker');

async function bootstrap(): Promise<void> {
  const workerModule = new WorkerModule();

  const shutdown = async (): Promise<void> => {
    logger.info('Shutting down worker...');
    await workerModule.close();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  await workerModule.start();
  logger.info('Worker started, waiting for jobs...');
}

bootstrap().catch((err) => {
  logger.error('Failed to start worker', {}, err as Error);
  process.exit(1);
});
