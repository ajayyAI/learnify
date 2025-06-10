'use server';

export type AppliedCoupon = {
  code: string;
  discount: number;
  discountType: 'percentage' | 'fixed';
  description?: string;
};

export type CouponResult =
  | { ok: true; coupon: AppliedCoupon }
  | { ok: false; message: string };

const validCoupons = {
  VE19310: {
    code: 'VE19310',
    discount: 10,
    discountType: 'percentage' as const,
    description: '10% off on all courses',
  },
} as const;

// biome-ignore lint/suspicious/useAwait: Required for Next.js Server Action
export async function validateCoupon(code: string): Promise<CouponResult> {
  const coupon = validCoupons[code as keyof typeof validCoupons];
  if (!coupon) return { ok: false, message: 'Invalid coupon code' };
  return { ok: true, coupon };
}
