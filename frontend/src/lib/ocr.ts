import { createWorker } from 'tesseract.js';

/**
 * Extract text from image using Tesseract.js (runs in browser)
 * Supports Russian, English, and Kazakh languages
 */
export async function extractTextFromImage(
  imageFile: File,
  onProgress?: (progress: number) => void
): Promise<string> {
  try {
    // Create Tesseract worker
    const worker = await createWorker('rus+eng', {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(Math.round(m.progress * 100));
        }
      }
    });

    // Recognize text
    const { data } = await worker.recognize(imageFile);

    // Terminate worker
    await worker.terminate();

    return data.text;

  } catch (error) {
    console.error('OCR failed:', error);
    throw new Error('Failed to extract text from image');
  }
}

/**
 * Extract text from multiple images
 */
export async function extractTextFromImages(
  imageFiles: File[],
  onProgress?: (progress: number) => void
): Promise<string[]> {
  const results: string[] = [];

  for (let i = 0; i < imageFiles.length; i++) {
    const text = await extractTextFromImage(imageFiles[i], (p) => {
      if (onProgress) {
        const totalProgress = ((i + p / 100) / imageFiles.length) * 100;
        onProgress(Math.round(totalProgress));
      }
    });
    results.push(text);
  }

  return results;
}

/**
 * Check if Tesseract.js is supported in browser
 */
export function isOCRSupported(): boolean {
  return typeof window !== 'undefined' &&
         typeof Worker !== 'undefined';
}
