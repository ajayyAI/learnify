import { sanitizeFileName } from "@/features/assets/utils/object-key.util";
import { v4 as uuidv4 } from "uuid";

const CERTIFICATE_KEY_PATTERN =
  /^assets\/documents\/certificates\/pdf\/([0-9a-fA-F-]+)\/certificate-([^/]+)/;

/**
 * Generate a unique object key for certificate PDFs in S3
 * @param certificateId The certificate ID
 * @param fileName Optional filename (defaults to certificate ID if not provided)
 * @returns S3 object key following the standard pattern
 */
export function generateCertificateObjectKey(
  certificateId: string,
  fileName?: string,
): string {
  const assetTypePlural = "documents";
  const entityTypePlural = "certificates";
  const purpose = "pdf";
  const pathUUID = uuidv4();
  const sanitized = sanitizeFileName(
    fileName || `certificate-${certificateId}`,
  );

  return `assets/${assetTypePlural}/${entityTypePlural}/${purpose}/${pathUUID}/${sanitized}`;
}

/**
 * Extract certificate ID from a certificate object key
 * @param objectKey The S3 object key
 * @returns The certificate ID if found, null otherwise
 */
export function extractCertificateIdFromKey(objectKey: string): string | null {
  const match = objectKey.match(CERTIFICATE_KEY_PATTERN);

  if (!match) {
    return null;
  }

  return match[2];
}
