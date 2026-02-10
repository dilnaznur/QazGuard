import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import { analyzeContent } from '../services/analyzer';
import { analyzeLink } from '../services/link-service';
import { saveJob, saveReport } from '../services/dynamodb';
import { AnalysisType, JobStatus } from '@qazverify/shared';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { url } = body;

    if (!url) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing url field' })
      };
    }

    const jobId = uuidv4();
    await saveJob({
      jobId,
      type: AnalysisType.LINK,
      status: JobStatus.PROCESSING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ttl: Math.floor(Date.now() / 1000) + 86400
    });

    // Analyze link
    const linkFeatures = await analyzeLink(url);

    // Analyze content
    const report = await analyzeContent({
      jobId,
      inputType: AnalysisType.LINK,
      extractedText: `URL: ${url}`,
      linkFeatures
    });

    await saveReport(jobId, report);
    await saveJob({
      jobId,
      type: AnalysisType.LINK,
      status: JobStatus.COMPLETED,
      createdAt: report.timestamp,
      updatedAt: new Date().toISOString(),
      ttl: Math.floor(Date.now() / 1000) + 86400
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ jobId, status: JobStatus.COMPLETED, report })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
