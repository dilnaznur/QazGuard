import { WebSocket } from 'ws';
import {
  WSMessageType,
  WSSessionStartedMessage,
  WSTranscriptUpdateMessage,
  WSRiskUpdateMessage,
  WSAlertMessage,
  WSSessionStoppedMessage,
  IncrementalScorer,
  RedFlagType,
  Severity
} from '@qazverify/shared';
import { TranscribeStreamingService } from './transcribe-streaming';

export class LiveSession {
  public sessionId: string;
  private ws: WebSocket;
  private transcribeService: TranscribeStreamingService;
  private scorer: IncrementalScorer;
  private fullTranscript: string = '';
  private lastRiskUpdate: number = 0;

  constructor(sessionId: string, ws: WebSocket) {
    this.sessionId = sessionId;
    this.ws = ws;
    this.transcribeService = new TranscribeStreamingService(this.onTranscript.bind(this));
    this.scorer = new IncrementalScorer();
  }

  async start(): Promise<void> {
    await this.transcribeService.start();

    const message: WSSessionStartedMessage = {
      type: WSMessageType.SESSION_STARTED,
      sessionId: this.sessionId
    };

    this.ws.send(JSON.stringify(message));
  }

  async processAudioChunk(audioBase64: string): Promise<void> {
    const audioBuffer = Buffer.from(audioBase64, 'base64');
    await this.transcribeService.sendAudio(audioBuffer);
  }

  async stop(generateReport: boolean = false): Promise<void> {
    await this.transcribeService.stop();

    // Optionally generate full report here
    let reportJobId: string | undefined;

    if (generateReport && this.fullTranscript.length > 0) {
      // TODO: Call backend API to generate full report
      // reportJobId = await generateFullReport(this.fullTranscript);
    }

    const message: WSSessionStoppedMessage = {
      type: WSMessageType.SESSION_STOPPED,
      sessionId: this.sessionId,
      reportJobId
    };

    this.ws.send(JSON.stringify(message));
  }

  cleanup(): void {
    this.transcribeService.stop();
  }

  private onTranscript(text: string, isFinal: boolean): void {
    // Send transcript update
    const transcriptMessage: WSTranscriptUpdateMessage = {
      type: WSMessageType.TRANSCRIPT_UPDATE,
      sessionId: this.sessionId,
      text,
      isFinal,
      timestamp: Date.now()
    };

    this.ws.send(JSON.stringify(transcriptMessage));

    // Update risk scoring
    if (isFinal) {
      this.fullTranscript += ' ' + text;
      this.scorer.appendText(text);

      // Check for new alerts
      const newAlerts = this.scorer.getNewAlerts();
      for (const alert of newAlerts) {
        const alertMessage: WSAlertMessage = {
          type: WSMessageType.ALERT,
          sessionId: this.sessionId,
          flagType: alert.type,
          message: this.getAlertMessage(alert.type),
          severity: alert.severity
        };

        this.ws.send(JSON.stringify(alertMessage));
      }

      // Send risk update (throttled to once per 2 seconds)
      const now = Date.now();
      if (now - this.lastRiskUpdate > 2000) {
        const riskScore = this.scorer.updateScore();
        const topFlags = this.scorer.getTopFlags();

        const riskMessage: WSRiskUpdateMessage = {
          type: WSMessageType.RISK_UPDATE,
          sessionId: this.sessionId,
          score: riskScore.score,
          topFlags
        };

        this.ws.send(JSON.stringify(riskMessage));
        this.lastRiskUpdate = now;
      }
    }
  }

  private getAlertMessage(flagType: RedFlagType): string {
    const messages: Record<RedFlagType, string> = {
      [RedFlagType.OTP_REQUEST]: '⚠️ Запрос СМС-кода обнаружен!',
      [RedFlagType.MONEY_TRANSFER]: '🚨 Просьба о переводе денег!',
      [RedFlagType.BANK_IMPERSONATION]: '⚠️ Подозрение на банковское мошенничество!',
      [RedFlagType.GOVERNMENT_IMPERSONATION]: '⚠️ Подозрение на мошенничество от имени госоргана!',
      [RedFlagType.REMOTE_ACCESS]: '🚨 Запрос удаленного доступа!',
      [RedFlagType.URGENCY]: '⏰ Искусственная спешка!',
      [RedFlagType.SECRECY]: '🤫 Просьба о секретности!',
      [RedFlagType.INVESTMENT_PROMISE]: '💰 Подозрительное инвестпредложение!',
      [RedFlagType.LINK_SPOOFING]: '🔗 Подозрительная ссылка!',
      [RedFlagType.COURIER_DELIVERY]: '📦 Подозрительная доставка!',
      [RedFlagType.RELATIVE_IN_TROUBLE]: '👨‍👩‍👧 Подозрение на мошенничество с родственником!',
      [RedFlagType.JOB_OFFER]: '💼 Подозрительное предложение работы!',
      [RedFlagType.MARKETPLACE_SCAM]: '🛒 Подозрение на мошенничество на маркетплейсе!',
      [RedFlagType.SUSPICIOUS_GRAMMAR]: '📝 Подозрительная грамматика!',
      [RedFlagType.PERSONAL_INFO_REQUEST]: '🔐 Запрос личных данных!',
      [RedFlagType.OTHER]: '⚠️ Обнаружен подозрительный паттерн!'
    };

    return messages[flagType] || '⚠️ Подозрительный контент!';
  }
}
