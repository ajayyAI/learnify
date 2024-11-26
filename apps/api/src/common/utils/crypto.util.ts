import { createHash } from "node:crypto";

export const hashString = (input: string): string => {
  return createHash("sha256").update(input).digest("hex");
};

export const hashIp = (ip: string): string => {
  return hashString(ip);
};
