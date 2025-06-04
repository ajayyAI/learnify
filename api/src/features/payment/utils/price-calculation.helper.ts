import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

/**
 * Helper class for price calculation operations with standardized decimal precision handling
 */
@Injectable()
export class PriceCalculationHelper {
  // Default precision for monetary calculations
  private readonly DEFAULT_PRECISION = 2;

  /**
   * Standardize decimal precision for monetary values
   * @param value The decimal value to standardize
   * @param precision Number of decimal places (defaults to 2)
   * @returns Standardized decimal with consistent precision
   */
  standardizePrecision(
    value: Prisma.Decimal,
    precision: number = this.DEFAULT_PRECISION,
  ): Prisma.Decimal {
    if (!value) {
      return new Prisma.Decimal(0);
    }

    // Use toFixed to get string with exact precision, then convert back to Decimal
    // This ensures consistent rounding behavior
    return new Prisma.Decimal(value.toFixed(precision));
  }

  /**
   * Calculate the current price of a course with comprehensive validation
   * @param course Course pricing information
   * @returns Current price with standardized precision
   * @throws BadRequestException for invalid pricing configurations
   */
  calculateCurrentPrice(course: {
    price: Prisma.Decimal;
    salePrice?: Prisma.Decimal;
    salePriceEndDate?: Date;
  }): Prisma.Decimal {
    // Validate base price
    if (course.price == null || course.price.lt(0)) {
      throw new BadRequestException('Invalid course price configuration');
    }

    // Early return if no sale price
    if (!course.salePrice) {
      return this.standardizePrecision(course.price);
    }

    // Validate sale price
    if (course.salePrice.lte(0) || course.salePrice.gte(course.price)) {
      return this.standardizePrecision(course.price);
    }

    // Check sale validity
    const isSaleActive =
      !course.salePriceEndDate || new Date() < course.salePriceEndDate;

    if (isSaleActive) {
      return this.standardizePrecision(course.salePrice);
    }

    return this.standardizePrecision(course.price);
  }
}
