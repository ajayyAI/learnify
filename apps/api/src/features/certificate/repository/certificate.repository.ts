import { AppConfigService } from "@/core/config/config.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable } from "@nestjs/common";
import { Certificate, CertificateStatus } from "@prisma/client";
import {
  CertificateIssuanceParams,
  CertificateUpdateParams,
} from "../interfaces/certificate.interface";

@Injectable()
export class CertificateRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
  ) {}

  /**
   * Find certificate by ID
   */
  async findById(id: string): Promise<Certificate | null> {
    return await this.prisma.certificate.findUnique({
      where: { id },
    });
  }

  /**
   * Find certificate by serial number
   */
  async findBySerialNumber(serialNumber: string): Promise<Certificate | null> {
    return await this.prisma.certificate.findUnique({
      where: { serialNumber },
    });
  }

  /**
   * Find certificate by public view ID
   */
  async findByPublicViewId(publicViewId: string): Promise<Certificate | null> {
    return await this.prisma.certificate.findUnique({
      where: { publicViewId },
    });
  }

  /**
   * Find certificate by enrollment ID
   */
  async findByEnrollmentId(enrollmentId: string): Promise<Certificate | null> {
    return await this.prisma.certificate.findUnique({
      where: { enrollmentId },
    });
  }

  /**
   * Find certificates by user ID
   */
  async findByUserId(userId: string): Promise<Certificate[]> {
    return await this.prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: "desc" },
    });
  }

  /**
   * Find certificates by course ID
   */
  async findByCourseId(courseId: string): Promise<Certificate[]> {
    return await this.prisma.certificate.findMany({
      where: { courseId },
      orderBy: { issuedAt: "desc" },
    });
  }

  /**
   * Create a new certificate
   */
  async create(params: CertificateIssuanceParams): Promise<Certificate> {
    const {
      enrollmentId,
      userId,
      courseId,
      recipientName,
      courseTitle,
      completionDate,
    } = params;

    // Generate unique IDs
    const serialNumber = crypto.randomUUID();
    const publicViewId = crypto.randomUUID();

    // Create the certificate
    return await this.prisma.certificate.create({
      data: {
        enrollmentId,
        userId,
        courseId,
        serialNumber,
        publicViewId,
        status: CertificateStatus.ISSUED,
        recipientName,
        courseTitle,
        completionDate,
        issuerName: this.configService.get("ORGANIZATION_NAME") || "Learnify",
        issuedAt: new Date(),
      },
    });
  }

  /**
   * Update certificate
   */
  async update(
    id: string,
    params: CertificateUpdateParams,
  ): Promise<Certificate> {
    return await this.prisma.certificate.update({
      where: { id },
      data: {
        ...params,
      },
    });
  }

  /**
   * Revoke certificate
   */
  async revoke(id: string, revocationReason: string): Promise<Certificate> {
    return await this.prisma.certificate.update({
      where: { id },
      data: {
        status: CertificateStatus.REVOKED,
        revocationReason,
      },
    });
  }
}
