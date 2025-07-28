import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { R2QueueController } from './r2-queue.controller';
import { R2Service } from './r2.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { AppConfigService } from '@/core/config/config.service';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { WebhookEventService } from '@/features/webhook-event/webhook-event.service';
import { R2QueueBatchSchema } from './dto/r2-queue.dto';

describe('R2QueueController', () => {
  let controller: R2QueueController;
  let mockPrisma: jest.Mocked<PrismaService>;
  let mockAssetStatusService: jest.Mocked<AssetStatusService>;
  let mockR2Service: jest.Mocked<R2Service>;
  let mockConfigService: jest.Mocked<AppConfigService>;
  let mockWebhookEventService: jest.Mocked<WebhookEventService>;

  const mockSecret = 'test-secret-key';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [R2QueueController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            asset: {
              findFirst: jest.fn(),
              findUnique: jest.fn(),
            },
          },
        },
        {
          provide: AssetStatusService,
          useValue: {
            updateStatus: jest.fn(),
          },
        },
        {
          provide: R2Service,
          useValue: {
            getObjectMetadata: jest.fn(),
          },
        },
        {
          provide: AppConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(mockSecret),
          },
        },
        {
          provide: WebhookEventService,
          useValue: {
            createOrGetEvent: jest.fn(),
            updateEventStatus: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<R2QueueController>(R2QueueController);
    mockPrisma = module.get(PrismaService);
    mockAssetStatusService = module.get(AssetStatusService);
    mockR2Service = module.get(R2Service);
    mockConfigService = module.get(AppConfigService);
    mockWebhookEventService = module.get(WebhookEventService);
  });

  describe('Security Header Validation', () => {
    it('should accept valid Cloudflare User-Agent', async () => {
      const headers = {
        'user-agent': 'cloudflare-webhooks/1.0',
        'content-type': 'application/json',
        'webhook-signature': 'valid-signature',
      };

      expect(async () => {
        await controller['validateSecurityHeaders'](headers);
      }).not.toThrow();
    });

    it('should reject invalid User-Agent', () => {
      const headers = {
        'user-agent': 'malicious-bot/1.0',
        'content-type': 'application/json',
        'webhook-signature': 'valid-signature',
      };

      expect(() =>
        controller['validateSecurityHeaders'](headers),
      ).toThrow(UnauthorizedException);
    });

    it('should reject invalid Content-Type', () => {
      const headers = {
        'user-agent': 'cloudflare-webhooks/1.0',
        'content-type': 'text/plain',
        'webhook-signature': 'valid-signature',
      };

      expect(() =>
        controller['validateSecurityHeaders'](headers),
      ).toThrow(BadRequestException);
    });

    it('should prevent header injection attacks', () => {
      const headers = {
        'user-agent': 'cloudflare-webhooks/1.0',
        'content-type': 'application/json',
        'malicious-header': 'value\ninjected-header: evil',
        'webhook-signature': 'valid-signature',
      };

      expect(() =>
        controller['validateSecurityHeaders'](headers),
      ).toThrow(BadRequestException);
    });
  });

  describe('Signature Verification', () => {
    it('should verify valid RFC 9421 signature', () => {
      const payload = '{"test": "data"}';
      const timestamp = Math.floor(Date.now() / 1000);
      const signatureInput = `${timestamp}.${payload}`;
      const expectedSig = createHmac('sha256', mockSecret)
        .update(signatureInput, 'utf8')
        .digest('hex');
      const signature = `sig1=${expectedSig}, t=${timestamp}`;

      expect(() => {
        controller['verifyQueueSignature'](payload, signature);
      }).not.toThrow();
    });

    it('should verify legacy HMAC signature', () => {
      const payload = '{"test": "data"}';
      const signature = createHmac('sha256', mockSecret).update(payload).digest('hex');

      expect(() => {
        controller['verifyQueueSignature'](payload, signature);
      }).not.toThrow();
    });

    it('should reject expired signatures', () => {
      const payload = '{"test": "data"}';
      const expiredTimestamp = Math.floor(Date.now() / 1000) - 600; // 10 minutes ago
      const signatureInput = `${expiredTimestamp}.${payload}`;
      const expectedSig = createHmac('sha256', mockSecret)
        .update(signatureInput, 'utf8')
        .digest('hex');
      const signature = `sig1=${expectedSig}, t=${expiredTimestamp}`;

      expect(() => {
        controller['verifyQueueSignature'](payload, signature);
      }).toThrow(UnauthorizedException);
    });

    it('should reject invalid signatures', () => {
      const payload = '{"test": "data"}';
      const invalidSignature = 'invalid-signature-value';

      expect(() => {
        controller['verifyQueueSignature'](payload, invalidSignature);
      }).toThrow(UnauthorizedException);
    });
  });

  describe('Input Validation', () => {
    it('should validate account ID format', () => {
      const invalidPayload = {
        messages: [{
          id: 'test-1',
          body: {
            account: 'invalid-account',
            action: 'PutObject' as const,
            bucket: 'test-bucket',
            eventTime: new Date().toISOString(),
            object: { key: 'test/asset-id/file.jpg' }
          },
          attempts: 1,
          timestamp: new Date()
        }]
      };

      expect(() => {
        R2QueueBatchSchema.parse(invalidPayload);
      }).toThrow();
    });

    it('should validate bucket name format', () => {
      const invalidPayload = {
        messages: [{
          id: 'test-1',
          body: {
            account: 'a'.repeat(32),
            action: 'PutObject' as const,
            bucket: 'Invalid_Bucket_Name',
            eventTime: new Date().toISOString(),
            object: { key: 'test/asset-id/file.jpg' }
          },
          attempts: 1,
          timestamp: new Date()
        }]
      };

      expect(() => {
        R2QueueBatchSchema.parse(invalidPayload);
      }).toThrow();
    });

    it('should prevent path traversal in object keys', () => {
      const maliciousPayload = {
        messages: [{
          id: 'test-1',
          body: {
            account: 'a'.repeat(32),
            action: 'PutObject' as const,
            bucket: 'test-bucket',
            eventTime: new Date().toISOString(),
            object: { key: '../../../etc/passwd' }
          },
          attempts: 1,
          timestamp: new Date()
        }]
      };

      expect(() => {
        R2QueueBatchSchema.parse(maliciousPayload);
      }).toThrow();
    });

    it('should validate event timestamp ranges', () => {
      const futurePayload = {
        messages: [{
          id: 'test-1',
          body: {
            account: 'a'.repeat(32),
            action: 'PutObject' as const,
            bucket: 'test-bucket',
            eventTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(), // 3 hours in future
            object: { key: 'test/asset-id/file.jpg' }
          },
          attempts: 1,
          timestamp: new Date()
        }]
      };

      expect(() => {
        R2QueueBatchSchema.parse(futurePayload);
      }).toThrow();
    });
  });

  describe('Processing', () => {
    it('should process valid R2 queue events', async () => {
      const validPayload = {
        messages: [{
          id: 'test-message-1',
          body: {
            account: 'a'.repeat(32),
            action: 'PutObject' as const,
            bucket: 'test-bucket',
            eventTime: new Date().toISOString(),
            object: { 
              key: 'test/asset-123/file.jpg',
              size: 12345,
              eTag: '"abc123def456"'
            }
          },
          attempts: 1,
          timestamp: new Date()
        }]
      };

      const headers = {
        'user-agent': 'cloudflare-webhooks/1.0',
        'content-type': 'application/json',
        'webhook-signature': createHmac('sha256', mockSecret)
          .update(JSON.stringify(validPayload))
          .digest('hex')
      };

      mockWebhookEventService.createOrGetEvent.mockResolvedValue({ id: 'webhook-1' } as any);
      (mockPrisma.asset.findFirst as jest.Mock).mockResolvedValue({ id: 'asset-123' });
      mockR2Service.getObjectMetadata.mockResolvedValue({
        contentLength: 12345,
        contentType: 'image/jpeg',
        etag: '"abc123def456"',
        lastModified: new Date(),
        metadata: {}
      });
      mockAssetStatusService.updateStatus.mockResolvedValue(undefined);
      mockWebhookEventService.updateEventStatus.mockResolvedValue(undefined);

      const result = await controller.processR2QueueEvents(validPayload as any, headers);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('processed', 1);
      expect(result).toHaveProperty('failed', 0);
      expect(result).toHaveProperty('processingTimeMs');
      expect(typeof result.processingTimeMs).toBe('number');
    });
  });
}); 