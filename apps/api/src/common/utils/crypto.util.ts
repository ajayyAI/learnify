import * as crypto from 'node:crypto';

/**
 * Hashes a string using SHA-256 algorithm
 * @param input string to hash
 * @returns Promise resolving to hashed string
 */
export const hashString = async (input: string): Promise<string> => {
    return crypto
        .createHash('sha256')
        .update(input)
        .digest('hex');
};

/**
 * Hashes an IP address using SHA-256
 * @param ip IP address to hash
 * @returns Promise resolving to hashed IP
 */
export const hashIp = async (ip: string): Promise<string> => {
    return hashString(ip);
};
