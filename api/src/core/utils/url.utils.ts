const TRAILING_SLASH_REGEX = /\/+$/;

export function normalizeBaseDomain(domain: string): string {
  if (!domain) {
    throw new Error('Domain is required');
  }

  // Remove trailing slashes for consistency
  const trimmed = domain.replace(TRAILING_SLASH_REGEX, '');

  // If scheme already present, return as-is
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // Default to HTTPS scheme
  return `https://${trimmed}`;
}
