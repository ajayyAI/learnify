import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { apiReference } from "@scalar/nestjs-api-reference";
import { patchNestJsSwagger } from "nestjs-zod";
import { AppConfigService } from "./core/config/config.service";

export function setupApiDocumentation(
  app: INestApplication,
  config: AppConfigService,
) {
  patchNestJsSwagger();

  const isProduction = config.get("NODE_ENV") === "production";

  if (isProduction && !config.get("ENABLE_SWAGGER")) {
    return;
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Learnify API")
    .setDescription("The Learnify API documentation")
    .setVersion(process.env.npm_package_version || "1.0.0")
    .addServer(`http://localhost:${config.get("PORT")}`, "Local environment")
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig, {
    deepScanRoutes: true,
    operationIdFactory: (_controllerKey: string, methodKey: string) =>
      methodKey,
  });

  // Set up traditional Swagger UI
  SwaggerModule.setup(`${config.get("API_PREFIX")}/swagger`, app, document);

  // Set up Scalar API Reference
  const apiPrefixPath = config.get("API_PREFIX");
  app.use(
    `/${apiPrefixPath}/reference`,
    apiReference({
      spec: {
        content: document,
      },
      theme: "none",
      cdn: "https://cdn.jsdelivr.net/npm/@scalar/api-reference@latest",
    }),
  );
}
