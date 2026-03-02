import { Worker } from 'bullmq';
import { bullRedisOpts } from '../../config/redis.js';
import { logger } from '../../config/logger.js';

/**
 * Simulated email worker — logs rather than sending real emails.
 * In production, swap the logger call for nodemailer / Resend / SES.
 */
export const emailWorker = new Worker(
  'email',
  async (job) => {
    const { type, to, firstName, tempPassword } = job.data;
    logger.info(`[EmailWorker] Processing job: ${job.name}`, { type, to });

    switch (type) {
      case 'invite':
        logger.info(`[EmailWorker] SEND INVITE EMAIL`, {
          to,
          subject: `You've been invited to join the platform`,
          body: `Hi ${firstName}, your temporary password is: ${tempPassword}. Please login and change it.`,
        });
        break;

      case 'password-reset':
        logger.info(`[EmailWorker] SEND PASSWORD RESET EMAIL`, {
          to,
          subject: `Password Reset`,
          body: `Hi ${firstName}, your new temporary password is: ${tempPassword}.`,
        });
        break;

      default:
        logger.warn('[EmailWorker] Unknown email type', { type });
    }

    // Simulate network delay
    await new Promise((r) => setTimeout(r, 300));
    return { sent: true, to };
  },
  {
    connection: bullRedisOpts,
    concurrency: 5,
    limiter: { max: 50, duration: 60_000 },
  }
);

emailWorker.on('completed', (job, result) => {
  logger.info(`[EmailWorker] Job completed`, { id: job.id, result });
});

emailWorker.on('failed', (job, err) => {
  logger.error(`[EmailWorker] Job failed`, { id: job.id, error: err.message });
});
