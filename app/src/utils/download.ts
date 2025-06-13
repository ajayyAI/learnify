/**
 * Utility function to download a file from a URL
 * @param url The URL of the file to download
 * @param filename The name to save the file as
 */
export async function downloadFile(
  url: string,
  filename: string
): Promise<void> {
  try {
    // First try using the fetch API for better control over the download
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'no-cache',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.style.display = 'none';

    // Open in a new tab as a fallback
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.location.href = blobUrl;
    } else {
      // If popup is blocked, trigger download directly
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    // Clean up
    setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
      if (newWindow) newWindow.focus();
    }, 100);
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Download error:', error);
    // Fallback to simple download if fetch fails
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
