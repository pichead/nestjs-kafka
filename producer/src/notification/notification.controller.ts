import { Controller, Post, Body, HttpCode } from '@nestjs/common';
import { NotificationService } from './notification.service';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post()
  @HttpCode(201)
  async sendNotification(@Body() body: { userId: string }) {
    await this.notificationService.sendToKafka(body.userId);
    return { success: true };
  }
}
