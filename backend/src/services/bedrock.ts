import {
  BedrockRuntimeClient,
  InvokeModelCommand
} from '@aws-sdk/client-bedrock-runtime';
import {
  LLMAnalysisInput,
  LLMAnalysisOutput,
  generateAnalysisPrompt,
  validateLLMResponse,
  generateFallbackResponse,
  FRAUD_DETECTION_SYSTEM_PROMPT
} from '@qazverify/shared';

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' });

const MODEL_ID = 'anthropic.claude-3-5-sonnet-20241022-v2:0'; // Claude 3.5 Sonnet

export async function callBedrockLLM(input: LLMAnalysisInput): Promise<LLMAnalysisOutput> {
  const userPrompt = generateAnalysisPrompt(input);

  const requestBody = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 4096,
    temperature: 0.3,
    system: FRAUD_DETECTION_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: userPrompt
      }
    ]
  };

  try {
    const command = new InvokeModelCommand({
      modelId: MODEL_ID,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(requestBody)
    });

    console.log('Invoking Bedrock model:', MODEL_ID);

    const response = await client.send(command);

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    console.log('Bedrock response:', JSON.stringify(responseBody).substring(0, 500));

    // Extract text from response
    const assistantMessage = responseBody.content[0].text;

    // Validate and parse
    const validated = validateLLMResponse(assistantMessage);

    if (!validated) {
      console.warn('LLM response validation failed, using fallback');
      return generateFallbackResponse(50); // Default medium risk
    }

    return validated;

  } catch (error) {
    console.error('Bedrock invocation failed:', error);
    throw error;
  }
}

// ============================================
// FAST LLM CALL (for live mode - uses Haiku)
// ============================================

const FAST_MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0'; // Claude 3 Haiku

export async function callFastLLM(text: string): Promise<LLMAnalysisOutput> {
  const userPrompt = generateAnalysisPrompt({
    extractedText: text
  });

  const requestBody = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 2048,
    temperature: 0.1,
    system: FRAUD_DETECTION_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: userPrompt
      }
    ]
  };

  try {
    const command = new InvokeModelCommand({
      modelId: FAST_MODEL_ID,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(requestBody)
    });

    const response = await client.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const assistantMessage = responseBody.content[0].text;

    const validated = validateLLMResponse(assistantMessage);

    if (!validated) {
      return generateFallbackResponse(50);
    }

    return validated;

  } catch (error) {
    console.error('Fast LLM call failed:', error);
    throw error;
  }
}
