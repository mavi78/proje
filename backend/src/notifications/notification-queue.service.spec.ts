import { Test, TestingModule } from '@nestjs/testing';
import {
  NotificationQueueService,
  QueuedNotification,
} from './notification-queue.service';
import { CacheService } from '../cache/cache.service';
import { EmailService } from './email.service';
import { SmsService } from './sms.service';
import { NotificationPriority } from './notification.service';

describe('NotificationQueueService', () => {
  let service: NotificationQueueService;
  let cacheService: CacheService;
  let emailService: EmailService;
  let smsService: SmsService;

  const mockNotification: QueuedNotification = {
    id: 'test-id',
    userId: 1,
    type: 'appointment_created',
    title: 'Test Notification',
    message: 'Test message',
    priority: NotificationPriority.HIGH,
    channels: {
      websocket: true,
      email: true,
      sms: false,
    },
    timestamp: new Date(),
    retryCount: 0,
    maxRetries: 3,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationQueueService,
        {
          provide: CacheService,
          useValue: {
            lpush: jest.fn(),
            rpop: jest.fn(),
            llen: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
        {
          provide: EmailService,
          useValue: {
            sendNotificationEmail: jest.fn(),
          },
        },
        {
          provide: SmsService,
          useValue: {
            sendNotificationSms: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<NotificationQueueService>(NotificationQueueService);
    cacheService = module.get<CacheService>(CacheService);
    emailService = module.get<EmailService>(EmailService);
    smsService = module.get<SmsService>(SmsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
