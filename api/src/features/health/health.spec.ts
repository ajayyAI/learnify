import { INestApplication, VersioningType } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../../app.module";
import { HealthController } from "./health.controller";
import { validationSchema } from "../../core/config/validation.schema";

describe("HealthController", () => {
  let app: INestApplication;
  let controller: HealthController;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Configure app similar to main.ts
    const config = validationSchema.parse(process.env);
    app.setGlobalPrefix(config.API_PREFIX);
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

    it("should return OK", () => {
      expect(controller.check()).toBe("OK");
    });
  });

  describe("Integration Tests", () => {
    it("GET /health should return OK with metadata", () => {
      return request(app.getHttpServer())
        .get("/api/v1/health")
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toBe("OK");
          expect(res.body.meta).toHaveProperty("timestamp");
        });
    });

    it("should handle concurrent requests", async () => {
      const requests = Array(3)
        .fill(null)
        .map(() =>
          request(app.getHttpServer())
            .get("/api/v1/health")
            .expect(200)
            .expect((res) => {
              expect(res.body.data).toBe("OK");
              expect(res.body.meta).toHaveProperty("timestamp");
            }),
        );

      await Promise.all(requests);
    });
  });
});
