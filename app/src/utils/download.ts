/**
 * Clean, unified download utility for files
 * @param url The URL of the file to download
 * @param filename The name to save the file as
 */
export function downloadFile(url: string, filename: string): void {
  try {
    // For presigned URLs with proper Content-Disposition headers,
    // use a hidden iframe to trigger download without navigation
    if (
      url.includes('X-Amz-Signature') ||
      url.includes('response-content-disposition')
    ) {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = url;
      document.body.appendChild(iframe);

      // Clean up after a short delay
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
      return;
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';

    // Don't use target="_blank" to avoid new tab
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: no
    console.error('Download error:', error);
    throw new Error('Failed to download file');
  }
}

/**
 * Creates a safe filename by replacing invalid characters with underscores
 */
export function createSafeFilename(title: string, extension: string): string {
  return `${title
    .replace(/[^\w\s-]/g, '_')
    .replace(/\s+/g, '_')
    .toLowerCase()}_certificate.${extension}`;
}
