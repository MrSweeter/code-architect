import { writeFileSync } from 'node:fs';
import type { Page } from 'playwright';

const QUALITY = 0.9;

export function dataUrl(png: Buffer): string {
    return `data:image/png;base64,${png.toString('base64')}`;
}

export function fromDataUrl(url: string): Buffer {
    return Buffer.from(url.split(',')[1] ?? '', 'base64');
}

/** Chrome writes the WebP, in a page of its own (`studio`). Transparent corners stay transparent. */
export async function writeWebp(studio: Page, file: string, png: Buffer): Promise<void> {
    const webp = await studio.evaluate(
        async ({ source, quality }) => {
            const image = new Image();
            image.src = source;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            canvas.getContext('2d')?.drawImage(image, 0, 0);
            return canvas.toDataURL('image/webp', quality);
        },
        { source: dataUrl(png), quality: QUALITY },
    );
    writeFileSync(file, fromDataUrl(webp));
}
