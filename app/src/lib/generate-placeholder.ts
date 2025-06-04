import fs from 'node:fs/promises';
import path from 'node:path';
import { getPlaiceholder } from 'plaiceholder';

const placeholderCache = new Map();

interface PlaceholderResult {
  base64: string;
  img: {
    src: string;
    height: number;
    width: number;
  };
}

export const generatePlaceholder = async (
  src: string
): Promise<PlaceholderResult> => {
  if (placeholderCache.has(src)) {
    return placeholderCache.get(src);
  }

  try {
    let buffer: Buffer;

    if (src.startsWith('http')) {
      const res = await fetch(src, { next: { revalidate: 60 * 60 * 24 } });

      if (!res.ok) {
        throw new Error(
          `Failed to fetch image: ${res.status} ${res.statusText}`
        );
      }

      buffer = Buffer.from(await res.arrayBuffer());
    } else {
      try {
        const imagePath = path.join(process.cwd(), 'public', src);
        buffer = await fs.readFile(imagePath);
      } catch (err) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error(`Error reading image file: ${src}`, err);
        throw new Error(`File not found: ${src}`);
      }
    }

    const {
      base64,
      metadata: { height, width },
    } = await getPlaiceholder(buffer, {
      size: 10,
      brightness: 1,
    });

    const result = {
      base64,
      img: { src, height, width },
    };

    placeholderCache.set(src, result);

    return result;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error(`Error generating placeholder for ${src}:`, error);

    const fallback = {
      base64:
        'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNlMmUyZTIiLz48L3N2Zz4=', // Light gray SVG
      img: { src, height: 1000, width: 1000 },
    };

    return fallback;
  }
};
