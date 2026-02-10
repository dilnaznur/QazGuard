import {
  TranscribeStreamingClient,
  StartStreamTranscriptionCommand,
  AudioStream,
  AudioEvent
} from '@aws-sdk/client-transcribe-streaming';

export class TranscribeStreamingService {
  private client: TranscribeStreamingClient;
  private audioStream?: AsyncIterable<AudioStream>;
  private onTranscriptCallback: (text: string, isFinal: boolean) => void;
  private audioGenerator?: { push: (chunk: Buffer) => void; end: () => void };

  constructor(onTranscript: (text: string, isFinal: boolean) => void) {
    this.client = new TranscribeStreamingClient({
      region: process.env.AWS_REGION || 'us-east-1'
    });
    this.onTranscriptCallback = onTranscript;
  }

  async start(): Promise<void> {
    // Create async generator for audio stream
    this.audioGenerator = this.createAudioGenerator();
    this.audioStream = this.audioGenerator as any;

    const command = new StartStreamTranscriptionCommand({
      LanguageCode: 'ru-RU', // Russian, can be made configurable
      MediaEncoding: 'pcm',
      MediaSampleRateHertz: 16000,
      AudioStream: this.audioStream
    });

    try {
      const response = await this.client.send(command);

      // Process transcript results
      if (response.TranscriptResultStream) {
        for await (const event of response.TranscriptResultStream) {
          if (event.TranscriptEvent) {
            const results = event.TranscriptEvent.Transcript?.Results || [];

            for (const result of results) {
              if (result.Alternatives && result.Alternatives.length > 0) {
                const transcript = result.Alternatives[0].Transcript || '';
                const isFinal = !result.IsPartial;

                if (transcript.length > 0) {
                  this.onTranscriptCallback(transcript, isFinal);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Transcribe streaming error:', error);
      throw error;
    }
  }

  async sendAudio(audioChunk: Buffer): Promise<void> {
    if (this.audioGenerator) {
      this.audioGenerator.push(audioChunk);
    }
  }

  async stop(): Promise<void> {
    if (this.audioGenerator) {
      this.audioGenerator.end();
    }
  }

  private createAudioGenerator(): any {
    const audioChunks: Buffer[] = [];
    let resolver: ((value: AudioEvent | PromiseLike<AudioEvent>) => void) | null = null;
    let ended = false;

    const generator = {
      async *[Symbol.asyncIterator]() {
        while (!ended || audioChunks.length > 0) {
          if (audioChunks.length > 0) {
            const chunk = audioChunks.shift()!;
            yield { AudioEvent: { AudioChunk: chunk } };
          } else if (!ended) {
            await new Promise<AudioEvent>(resolve => {
              resolver = resolve;
            });
            resolver = null;
          }
        }
      },
      push: (chunk: Buffer) => {
        audioChunks.push(chunk);
        if (resolver) {
          resolver({ AudioEvent: { AudioChunk: chunk } });
        }
      },
      end: () => {
        ended = true;
        if (resolver) {
          resolver({ AudioEvent: { AudioChunk: Buffer.from([]) } });
        }
      }
    };

    return generator;
  }
}
