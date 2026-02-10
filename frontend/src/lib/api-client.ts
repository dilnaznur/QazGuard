import { Report } from '@qazverify/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export interface AnalysisResponse {
  jobId: string;
  status: string;
  report?: Report;
}

/**
 * Analyze text for fraud indicators
 */
export async function analyzeText(text: string, language?: string): Promise<AnalysisResponse> {
  const response = await fetch(`${API_BASE}/analyze/text`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text, language })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Analysis failed');
  }

  return response.json();
}

/**
 * Analyze URL for phishing and fraud
 */
export async function analyzeLink(url: string): Promise<AnalysisResponse> {
  const response = await fetch(`${API_BASE}/analyze/link`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Analysis failed');
  }

  return response.json();
}

/**
 * Analyze screenshot (OCR + text analysis)
 */
export async function analyzeScreenshot(file: File): Promise<AnalysisResponse> {
  // Import OCR utility
  const { extractTextFromImage } = await import('./ocr');

  // Extract text from image (runs in browser)
  const extractedText = await extractTextFromImage(file);

  // Analyze extracted text
  return analyzeText(extractedText);
}

/**
 * Analyze document (PDF/DOCX)
 */
export async function analyzeDocument(file: File): Promise<AnalysisResponse> {
  // For free version, we'll use a simple approach:
  // 1. For images: use OCR
  // 2. For PDFs: extract text on backend
  // 3. For text files: read directly

  const fileType = file.type;

  if (fileType.startsWith('image/')) {
    return analyzeScreenshot(file);
  }

  // For other file types, we'd need a backend endpoint
  // For now, return error
  throw new Error('Document analysis requires file upload - coming soon in free version');
}

/**
 * Analyze audio file
 */
export async function analyzeAudio(file: File): Promise<AnalysisResponse> {
  throw new Error('Audio analysis requires transcription service - use Live Mode instead');
}

/**
 * Get analysis status
 */
export async function getAnalysisStatus(jobId: string): Promise<AnalysisResponse> {
  const response = await fetch(`${API_BASE}/analyze/status/${jobId}`);

  if (!response.ok) {
    throw new Error('Failed to get analysis status');
  }

  return response.json();
}
