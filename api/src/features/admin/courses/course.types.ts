import { Prisma } from '@prisma/client';

export type FullCourse = Prisma.CourseGetPayload<{
  include: {
    category: true;
    creator: {
      select: {
        id: true;
        name: true;
        email: true;
        image: true;
        bio: true;
        headline: true;
      };
    };
    thumbnail: true;
    promoVideo: true;
    chapters: {
      include: {
        lessons: {
          include: {
            mediaAsset: true;
            resources: {
              include: {
                asset: {
                  select: {
                    id: true;
                    fileName: true;
                    mimeType: true;
                    objectKey: true;
                    status: true;
                  };
                };
              };
            };
          };
        };
      };
    };
    instructors: { include: { instructor: true } };
  };
}>;

/**  Minimal price bag used by the helper methods below */
export interface PriceBag {
  price: number | Prisma.Decimal | null;
  salePrice: number | Prisma.Decimal | null;
  salePriceEndDate: Date | null;
}

/** Lesson content structure for document lessons */
export interface LessonDocumentContent {
  body: string;
  format?: string;
  wordCount?: number;
  estimatedReadTime?: number;
}

/** Type for lesson content field which can be document content or other formats */
export type LessonContent = LessonDocumentContent | Record<string, unknown>;
