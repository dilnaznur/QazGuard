import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import { analyzeContent } from '../services/analyzer';
import { saveJob, saveReport } from '../services/dynamodb';
import { AnalysisType, JobStatus } from '@qazverify/shared';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('analyze-text invoked', JSON.stringify(event));

  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Content-Type': 'application/json'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    if (!event.body) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing request body' })
      };
    }

    const body = JSON.parse(event.body);
    const { text, language } = body;

    if (!text || typeof text !== 'string') {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid or missing text field' })
      };
    }

    // Create job
    const jobId = uuidv4();
    await saveJob({
      jobId,
      type: AnalysisType.TEXT,
      status: JobStatus.PROCESSING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ttl: Math.floor(Date.now() / 1000) + 86400 // 24 hours
    });

    // Analyze content
    const report = await analyzeContent({
      jobId,
      inputType: AnalysisType.TEXT,
      extractedText: text,
      language
    });

    // Save report
    await saveReport(jobId, report);

    // Update job status
    await saveJob({
      jobId,
      type: AnalysisType.TEXT,
      status: JobStatus.COMPLETED,
      createdAt: report.timestamp,
      updatedAt: new Date().toISOString(),
      ttl: Math.floor(Date.now() / 1000) + 86400
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        jobId,
        status: JobStatus.COMPLETED,
        report
      })
    };

  } catch (error) {
    console.error('Error in analyze-text:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};
