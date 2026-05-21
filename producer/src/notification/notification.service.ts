import { Injectable, Inject, OnModuleInit, Logger } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';

@Injectable()
export class NotificationService implements OnModuleInit {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @Inject('KAFKA_SERVICE') private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    // Connect to Kafka broker when the module starts
    await this.kafkaClient.connect();
    this.logger.log('Connected to Kafka broker successfully.');
  }

  async sendToKafka(userId: string): Promise<void> {
    this.logger.debug(`Publishing notification event for user: ${userId}`);
    // Emit is fire-and-forget event pattern, which fits this POC perfectly
    this.kafkaClient.emit('notification-topic', { userId });
  }
}
