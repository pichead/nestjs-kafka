import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationService } from './notification.service';

@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(private readonly notificationService: NotificationService) { }

  count = 0


  @EventPattern('notification-topic')
  async handleNotification(@Payload() data: { userId: string }) {
    // Kafkajs or NestJS sends data as an object, make sure to extract it safely
    const userId = data?.userId;

    if (!userId) {
      this.logger.warn('Received message without valid userId. Skipping.');
      return;
    }
    this.count++
    this.logger.log(`Received notification request event for userId: ${userId}`);
    await this.notificationService.processNotification(userId);
    console.log("complete : ", this.count)
  }
}
