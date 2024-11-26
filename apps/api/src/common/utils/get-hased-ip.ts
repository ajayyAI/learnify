import { hashIp } from "./crypto.util";

export const getHashedUserIp = async (
  userIp: string,
): Promise<string | null> => {
  return userIp ? await hashIp(userIp) : null;
};
