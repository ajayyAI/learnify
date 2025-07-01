import { AppConfigService } from '@/core/config/config.service';
import { R2Service } from '@/features/r2';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AssetStatus, InstructorStatus, UserRole } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { ERROR_MESSAGES } from '../constants';
import { AssetStatusService } from './asset-status.service';

// ================
// ASSET CONFIRMATION: This will be removed after the webhook from R2 is implemented.
// ================
@Injectable()
export class AssetConfirmationService {
  private readonly logger = new Logger(AssetConfirmationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetStatusService: AssetStatusService,
    private readonly r2Service: R2Service,
    private readonly configService: AppConfigService,
  ) {}

  public async confirmAssetUpload(
    assetId: string,
    user: { id: string; role: UserRole },
  ): Promise<void> {
    const operationDescription = `Confirm upload for asset ${assetId}`;
    this.logger.log(`Starting: ${operationDescription}`);

    await this.prisma.$transaction(
      async (tx) => {
        // 1. Fetch the asset
        const asset = await tx.asset.findUnique({
          where: { id: assetId },
          select: {
            id: true,
            status: true,
            type: true,
            objectKey: true,
            bucketName: true,
            mimeType: true,
            fileSizeBytes: true,
            metadata: true,
            visibility: true,
          },
        });

        if (!asset) {
          throw new NotFoundException(
            ERROR_MESSAGES.ASSET_NOT_FOUND.replace('%s', assetId),
          );
        }

        // 2. Validate status
        if (asset.status !== AssetStatus.PENDING) {
          if (asset.status === AssetStatus.READY) {
            this.logger.warn(
              `Attempted to confirm asset ${assetId} which is already READY.`,
            );
            throw new BadRequestException(
              `Asset ${assetId} is already in READY status.`,
            );
          }
          throw new BadRequestException(
            ERROR_MESSAGES.INVALID_ASSET_STATUS.replace(
              '%s',
              asset.status,
            ).replace('%s', AssetStatus.PENDING),
          );
        }

        // 3. Validate bucket allow-list (security hardening)
        const publicBucket = this.configService.get('R2_PUBLIC_ASSET_BUCKET');
        const privateBucket = this.configService.get('R2_PRIVATE_ASSET_BUCKET');
        const allowedBuckets = [publicBucket, privateBucket, 'mux'];

        if (!allowedBuckets.includes(asset.bucketName)) {
          throw new ForbiddenException(
            `Bucket ${asset.bucketName} is not allowed for confirmation`,
          );
        }

        // 4. Ownership / authorization checks (delegated)
        const metadata = (asset.metadata as Record<string, unknown>) || {};
        await this.ensureUserCanConfirm(user, metadata, tx);

        // 5. Skip manual confirmation for Mux assets
        if (asset.bucketName === 'mux') {
          this.logger.warn(
            `Manual confirmation attempted for Mux asset ${assetId}. This asset status is updated via Mux webhooks.`,
          );
          throw new BadRequestException(
            `Manual confirmation is not applicable for asset ${assetId} as it is processed by Mux. Status updates occur via webhooks.`,
          );
        }

        // 6. Verify the actual upload in R2
        this.logger.debug(`Verifying R2 upload for asset ${assetId}...`);
        await this.r2Service.verifyR2Upload({
          id: asset.id,
          objectKey: asset.objectKey,
          bucketName: asset.bucketName,
          fileSizeBytes: Number(asset.fileSizeBytes),
          mimeType: asset.mimeType ?? undefined,
        });
        this.logger.debug(`R2 upload verified for asset ${assetId}.`);

        // 7. Update asset status and related entities
        await this.assetStatusService.updateStatus(
          assetId,
          AssetStatus.READY,
          { statusUpdatedAt: new Date().toISOString() },
          tx,
        );

        await this.assetStatusService.updateRelations(assetId, tx);
      },
      {
        maxWait: 10000,
        timeout: 20000,
      },
    );

    this.logger.log(`Completed: ${operationDescription}`);
  }

  /**
   * Centralised authorization logic for asset confirmation.
   * Throws ForbiddenException when the user is not permitted.
   */
  private async ensureUserCanConfirm(
    user: { id: string; role: UserRole },
    metadata: Record<string, unknown>,
    tx: PrismaService | Prisma.TransactionClient,
  ): Promise<void> {
    const isAdmin = user.role === UserRole.ADMIN;
    if (isAdmin) return; // admins are always allowed

    // Avatar / user-specific asset
    if (metadata.userId && user.id === (metadata.userId as string)) return;

    // Lesson-specific asset → allow course creator or accepted instructor
    if (metadata.lessonId) {
      const lesson = await tx.lesson.findUnique({
        where: { id: metadata.lessonId as string },
        select: { chapter: { select: { courseId: true } } },
      });

      if (!lesson) {
        throw new NotFoundException(
          `Lesson ${metadata.lessonId as string} not found`,
        );
      }

      const { courseId } = lesson.chapter;
      if (await this.isCourseOwnerOrInstructor(user.id, courseId, tx)) return;
    }

    // Course-level asset (thumbnail, promo, etc.)
    if (metadata.courseId) {
      const courseId = metadata.courseId as string;
      if (await this.isCourseOwnerOrInstructor(user.id, courseId, tx)) return;
    }

    throw new ForbiddenException(
      'You are not authorized to confirm this asset',
    );
  }

  /** Helper to verify if user is course owner or accepted instructor */
  private async isCourseOwnerOrInstructor(
    userId: string,
    courseId: string,
    tx: PrismaService | Prisma.TransactionClient,
  ): Promise<boolean> {
    const course = await tx.course.findUnique({
      where: { id: courseId },
      select: { creatorId: true },
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    if (course.creatorId === userId) return true;

    const instructor = await tx.courseInstructor.findFirst({
      where: {
        courseId,
        instructorId: userId,
        status: InstructorStatus.ACCEPTED,
      },
      select: { courseId: true },
    });

    return Boolean(instructor);
  }
}
