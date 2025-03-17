import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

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
   * Calculate the current price of a course considering sales
   * @param course Course with price information
   * @returns Current price with standardized precision
   */
  calculateCurrentPrice(course: {
    price: Prisma.Decimal;
    salePrice?: Prisma.Decimal;
    salePriceEndDate?: Date;
  }): Prisma.Decimal {
    // Check if sale price is valid
    if (
      course.salePrice &&
      course.salePriceEndDate &&
      new Date() < course.salePriceEndDate
    ) {
      return this.standardizePrecision(course.salePrice);
    }

    return this.standardizePrecision(course.price);
  }

  /**
   * Apply discount to a price
   * @param price Base price
   * @param discountAmount Amount to discount
   * @returns Price after discount with standardized precision
   */
  applyDiscount(
    price: Prisma.Decimal,
    discountAmount?: Prisma.Decimal,
  ): Prisma.Decimal {
    if (!discountAmount || discountAmount.equals(new Prisma.Decimal(0))) {
      return this.standardizePrecision(price);
    }

    const discountedPrice = price.sub(discountAmount);
    return this.standardizePrecision(
      discountedPrice.lt(new Prisma.Decimal(0))
        ? new Prisma.Decimal(0)
        : discountedPrice,
    );
  }

  /**
   * Calculate tax for a price
   * @param price Base price
   * @param taxRate Tax rate (e.g., 0.18 for 18%)
   * @returns Tax amount with standardized precision
   */
  calculateTax(price: Prisma.Decimal, taxRate: number): Prisma.Decimal {
    return this.standardizePrecision(price.mul(new Prisma.Decimal(taxRate)));
  }

  /**
   * Sum multiple decimal values with consistent precision
   * @param values Array of decimal values to sum
   * @returns Sum with standardized precision
   */
  sumValues(values: Prisma.Decimal[]): Prisma.Decimal {
    if (!values || values.length === 0) {
      return new Prisma.Decimal(0);
    }

    const sum = values.reduce(
      (total, current) => total.add(current || new Prisma.Decimal(0)),
      new Prisma.Decimal(0),
    );

    return this.standardizePrecision(sum);
  }

  /**
   * Convert a decimal to sanitized fixed-point string for safe display
   * @param value Decimal value to convert
   * @returns String representation with fixed precision
   */
  toDisplayString(value: Prisma.Decimal): string {
    return this.standardizePrecision(value).toFixed(this.DEFAULT_PRECISION);
  }

  /**
   * Convert a raw number or string to a standardized Decimal
   * @param value Raw value to convert
   * @returns Standardized Decimal
   */
  toDecimal(value: number | string): Prisma.Decimal {
    try {
      const decimal = new Prisma.Decimal(value);
      return this.standardizePrecision(decimal);
    } catch (_error) {
      return new Prisma.Decimal(0);
    }
  }
}
