import { 
  INestApplication, 
  RequestMethod, 
  ValidationPipe, 
  VersioningType,
} from '@nestjs/common';
import { Test, TestingModule } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "@/app.module";
import { HealthController } from "./health.controller";
import { validationSchema } from "@/core/config/validation.schema";

describe("HealthController", () => {
  let app: INestApplication;
  let controller: HealthController;
  let config: ReturnType<typeof validationSchema.parse>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Configure app similar to main.ts
    config = validationSchema.parse(process.env);
    
    // Apply global pipes
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    
    // Set global prefix
    app.setGlobalPrefix(config.API_PREFIX, {
      exclude: [
        { path: '/', method: RequestMethod.GET },
        { path: 'health', method: RequestMethod.GET },
      ],
    });
    
    app.enableVersioning({
      type: VersioningType.URI,
    });

    await app.init();
    controller = moduleFixture.get<HealthController>(HealthController);
  });

  afterAll(async () => {
    await app.close();
  });

  describe("Unit Tests", () => {
    it("should be defined", () => {
      expect(controller).toBeDefined();
    });

    it("should return OK for health check", () => {
      expect(controller.check()).toBe("OK");
    });

    it("should return status object for root endpoint", () => {
      const result = controller.getRoot();
      expect(result).toHaveProperty("status", "ok");
      expect(result).toHaveProperty("message", "Learnify API is running");
      expect(result).toHaveProperty("timestamp");
    });
  });

  describe("Integration Tests", () => {
    describe("Health Check Endpoint (/health)", () => {
      it("should return OK with metadata", () => {
        return request(app.getHttpServer())
          .get("/health")
          .expect(200)
          .expect((res) => {
            // Check the response has the expected structure
            expect(res.body).toMatchObject({
              success: true,
              data: 'OK',
              meta: {
                method: 'GET',
                path: '/health',
                statusCode: 200,
              },
            });
            
            // Check dynamic meta fields
            expect(res.body.meta).toHaveProperty('apiVersion');
            expect(res.body.meta).toHaveProperty('timestamp');
            expect(res.body.meta).toHaveProperty('requestId');
            expect(res.body.meta).toHaveProperty('processingTime');
          });
      });

      it("should handle concurrent requests", async () => {
        const requests = Array(3)
          .fill(null)
          .map(() =>
            request(app.getHttpServer())
              .get("/health")
              .expect(200)
              .expect((res) => {
                expect(res.body).toMatchObject({
                  success: true,
                  data: "OK",
                });
              })
          );

        await Promise.all(requests);
      });
    });

    describe("Root Endpoint (/)", () => {
      it("should return status object with timestamp", () => {
        return request(app.getHttpServer())
          .get("/")
          .expect(200)
          .expect((res) => {
            // Check the response has the expected structure
            expect(res.body).toMatchObject({
              success: true,
              data: {
                status: "ok",
                message: "Learnify API is running",
              },
              meta: {
                method: "GET",
                path: "/",
                statusCode: 200,
              },
            });
            
            // Check dynamic fields in data
            expect(res.body.data).toHaveProperty("timestamp");
            expect(new Date(res.body.data.timestamp).getTime()).not.toBeNaN();
            
            // Check dynamic meta fields
            expect(res.body.meta).toHaveProperty("apiVersion");
            expect(res.body.meta).toHaveProperty("timestamp");
            expect(res.body.meta).toHaveProperty("requestId");
            expect(res.body.meta).toHaveProperty("processingTime");
          });
      });
    });
  });
});
