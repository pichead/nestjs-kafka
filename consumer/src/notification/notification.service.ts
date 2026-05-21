import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Notification } from './entity/notification.model';
import Redis from 'ioredis';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectModel(Notification)
    private readonly notificationModel: typeof Notification,
    @Inject('REDIS_CLIENT')
    private readonly redisClient: Redis,
  ) {}

  async processNotification(userId: string): Promise<void> {
    const redisKey = `noti:sent:${userId}`;

    try {
      // 1. Check Redis cache first to see if this user has already been processed
      const isAlreadySent = await this.redisClient.get(redisKey);
      
      if (isAlreadySent === 'true') {
        this.logger.log(`[Deduplication] User ${userId} already notified. Skipping database write.`);
        return;
      }

      // 2. If not processed, save to PostgreSQL using Sequelize ORM
      this.logger.log(`[Database] User ${userId} not processed. Saving to PostgreSQL...`);
      
      await this.notificationModel.create({
        userId,
        isNoti: true,
      });

      // 3. Write processed state to Redis to prevent future duplicates
      this.logger.log(`[Redis] Setting cache key: ${redisKey}`);
      await this.redisClient.set(redisKey, 'true');

      this.logger.log(`[Success] Processed and saved notification for user ${userId}`);
    } catch (error) {
      this.logger.error(
        `[Failure] Failed to process notification for user ${userId}: ${error.message}`
      );
      // Re-throw the error so that the Kafka Consumer does NOT commit the message,
      // letting the default KafkaJS retry mechanism (Option A: 5 retries, exponential backoff) kick in.
      throw error;
    }
  }
}
