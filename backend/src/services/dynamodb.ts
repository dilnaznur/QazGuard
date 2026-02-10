import {
  DynamoDBClient,
  PutItemCommand,
  GetItemCommand,
  UpdateItemCommand
} from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { Job, Report } from '@qazverify/shared';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

const JOBS_TABLE = process.env.JOBS_TABLE_NAME || 'qazverify-jobs';
const REPORTS_TABLE = process.env.REPORTS_TABLE_NAME || 'qazverify-reports';

// ============================================
// JOBS TABLE
// ============================================

export async function saveJob(job: Job): Promise<void> {
  const command = new PutItemCommand({
    TableName: JOBS_TABLE,
    Item: marshall(job, { removeUndefinedValues: true })
  });

  await client.send(command);
}

export async function getJob(jobId: string): Promise<Job | null> {
  const command = new GetItemCommand({
    TableName: JOBS_TABLE,
    Key: marshall({ jobId })
  });

  const response = await client.send(command);

  if (!response.Item) {
    return null;
  }

  return unmarshall(response.Item) as Job;
}

export async function updateJobStatus(jobId: string, status: string, error?: string): Promise<void> {
  const updateExpression = error
    ? 'SET #status = :status, #error = :error, #updatedAt = :updatedAt'
    : 'SET #status = :status, #updatedAt = :updatedAt';

  const expressionAttributeValues = error
    ? marshall({
        ':status': status,
        ':error': error,
        ':updatedAt': new Date().toISOString()
      })
    : marshall({
        ':status': status,
        ':updatedAt': new Date().toISOString()
      });

  const command = new UpdateItemCommand({
    TableName: JOBS_TABLE,
    Key: marshall({ jobId }),
    UpdateExpression: updateExpression,
    ExpressionAttributeNames: {
      '#status': 'status',
      '#updatedAt': 'updatedAt',
      ...(error && { '#error': 'error' })
    },
    ExpressionAttributeValues: expressionAttributeValues
  });

  await client.send(command);
}

// ============================================
// REPORTS TABLE
// ============================================

export async function saveReport(jobId: string, report: Report): Promise<void> {
  const ttl = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60); // 7 days

  const command = new PutItemCommand({
    TableName: REPORTS_TABLE,
    Item: marshall({
      jobId,
      report,
      createdAt: new Date().toISOString(),
      ttl
    }, { removeUndefinedValues: true })
  });

  await client.send(command);
}

export async function getReport(jobId: string): Promise<Report | null> {
  const command = new GetItemCommand({
    TableName: REPORTS_TABLE,
    Key: marshall({ jobId })
  });

  const response = await client.send(command);

  if (!response.Item) {
    return null;
  }

  const item = unmarshall(response.Item);
  return item.report as Report;
}
