import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('email-notification')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  process(job: Job<{ orderId: string; userEmail: string }>): Promise<void> {
    this.logger.log(
      `Processing email job for order ${job.data.orderId}. Attempt #${job.attemptsMade + 1}`,
    );

    if (Math.random() < 0.3) {
      throw new Error('Simulated SMTP Service Failure');
    }

    this.logger.log(`Email successfully sent for order ${job.data.orderId}`);

    return Promise.resolve();
  }
}
