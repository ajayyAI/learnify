import 'server-only';
import { env } from '@learnify/env';
import Razorpay from 'razorpay';

export const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_SECRET_KEY,
});
