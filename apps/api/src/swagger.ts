import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { patchNestJsSwagger } from "nestjs-zod";
import { validationSchema } from "./core/config/validation.schema";

export function setupSwagger(app: INestApplication) {
  // Apply zodOpenApi patch
  patchNestJsSwagger();

  const config = validationSchema.parse(process.env);
  const isProduction = process.env.NODE_ENV === "production";

  // Only enable Swagger in non-production environments unless explicitly allowed
  if (isProduction && !process.env.ENABLE_SWAGGER) {
    return;
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Learnify API")
    .setDescription("The Learnify API documentation")
    .setVersion(process.env.npm_package_version || "1.0.0")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "Access Token",
        description: "Enter your access token (JWT)",
        in: "header",
      },
      "access-token",
    )
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "Refresh Token",
        description: "Enter your refresh token (JWT)",
        in: "header",
      },
      "refresh-token",
    )
    .addServer(`http://localhost:${config.PORT}`, "Local environment")
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig, {
    deepScanRoutes: true,
    operationIdFactory: (_controllerKey: string, methodKey: string) =>
      methodKey,
  });

  SwaggerModule.setup(`${config.API_PREFIX}/docs`, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: "alpha",
      operationsSorter: "alpha",
      docExpansion: "none",
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      tryItOutEnabled: !isProduction,
    },
    customCssUrl: isProduction
      ? "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui.min.css"
      : undefined,
    customJs: isProduction
      ? "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-bundle.min.js"
      : undefined,
    customfavIcon: "/favicon.ico",
  });
}
