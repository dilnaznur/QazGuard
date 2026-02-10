import { LinkFeatures, analyzeUrl, expandUrl, extractUrls } from '@qazverify/shared';

export async function analyzeLinkFeatures(text: string): Promise<LinkFeatures[]> {
  const urls = extractUrls(text);

  if (urls.length === 0) {
    return [];
  }

  const analyses = await Promise.all(
    urls.map(url => analyzeUrl(url))
  );

  return analyses;
}

export async function analyzeLink(url: string): Promise<LinkFeatures> {
  // Expand URL if shortened
  const redirectChain = await expandUrl(url);

  const features = await analyzeUrl(url);

  if (redirectChain.length > 1) {
    features.redirectChain = redirectChain;
    features.finalUrl = redirectChain[redirectChain.length - 1];
  }

  return features;
}
