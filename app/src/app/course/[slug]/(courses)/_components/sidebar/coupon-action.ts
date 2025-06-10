'use server';

export type AppliedCoupon = {
  code: string;
  discount: number;
  discountType: 'percentage' | 'fixed';
  description?: string;
};

const _validCoupons = {
  SAVE10: {
    code: 'SAVE10',
    discount: 10,
    discountType: 'percentage' as const,
    description: '10% off on all courses',
  },
  WELCOME20: {
    code: 'WELCOME20',
    discount: 20,
    discountType: 'percentage' as const,
    description: '20% welcome discount',
  },
  FLAT500: {
    code: 'FLAT500',
    discount: 500,
    discountType: 'fixed' as const,
    description: '₹500 flat discount',
  },
} as const;

export async function validateCoupon(_code: string): Promise<AppliedCoupon> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  throw new Error('Invalid coupon code');

  // Future implementation can use the validCoupons object like this:
  // const coupon = validCoupons[code as keyof typeof validCoupons];
  // if (!coupon) {
  //   throw new Error('Invalid coupon code');
  // }
  // return coupon;
}
