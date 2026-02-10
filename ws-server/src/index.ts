import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { LiveSession } from './session';
import { WSClientMessage, WSMessageType, WSErrorMessage } from '@qazverify/shared';

const PORT = parseInt(process.env.PORT || '8080', 10);

const wss = new WebSocketServer({ port: PORT });

const sessions = new Map<string, LiveSession>();

console.log(`WebSocket server started on port ${PORT}`);

wss.on('connection', (ws: WebSocket) => {
  console.log('New WebSocket connection');

  let currentSession: LiveSession | null = null;

  ws.on('message', async (data: Buffer) => {
    try {
      const message: WSClientMessage = JSON.parse(data.toString());

      switch (message.type) {
        case WSMessageType.START_SESSION: {
          if (currentSession) {
            sendError(ws, 'SESSION_ALREADY_ACTIVE', 'Session already active');
            return;
          }

          const sessionId = message.sessionId || uuidv4();
          currentSession = new LiveSession(sessionId, ws);
          sessions.set(sessionId, currentSession);

          await currentSession.start();
          console.log(`Session started: ${sessionId}`);
          break;
        }

        case WSMessageType.AUDIO_CHUNK: {
          if (!currentSession) {
            sendError(ws, 'NO_ACTIVE_SESSION', 'No active session');
            return;
          }

          await currentSession.processAudioChunk(message.audio);
          break;
        }

        case WSMessageType.STOP_SESSION: {
          if (!currentSession) {
            sendError(ws, 'NO_ACTIVE_SESSION', 'No active session');
            return;
          }

          await currentSession.stop(message.generateReport);
          sessions.delete(currentSession.sessionId);
          currentSession = null;
          console.log(`Session stopped: ${message.sessionId}`);
          break;
        }

        default:
          sendError(ws, 'UNKNOWN_MESSAGE_TYPE', 'Unknown message type');
      }

    } catch (error) {
      console.error('Error handling message:', error);
      sendError(ws, 'INTERNAL_ERROR', 'Internal server error');
    }
  });

  ws.on('close', () => {
    console.log('WebSocket connection closed');

    if (currentSession) {
      currentSession.cleanup();
      sessions.delete(currentSession.sessionId);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

function sendError(ws: WebSocket, code: string, message: string): void {
  const error: WSErrorMessage = {
    type: WSMessageType.ERROR,
    code,
    message
  };

  ws.send(JSON.stringify(error));
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  wss.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
