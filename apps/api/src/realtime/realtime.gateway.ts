import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { JwtUserPayload } from '../common/guards/auth.guards';
import { isOriginAllowed } from '../common/cors.util';

@WebSocketGateway({
  cors: {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`WebSocket origin not allowed by CORS: ${origin ?? 'unknown'}`));
      }
    },
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        (client.handshake.headers?.authorization?.replace('Bearer ', '') as string | undefined);
      if (token) {
        const payload = await this.jwtService.verifyAsync<JwtUserPayload>(token, {
          secret:
            process.env.JWT_ACCESS_SECRET || 'iczplay-dev-access-secret-change-in-production-32chars',
        });
        if (payload?.sub && payload.type === 'USER') {
          await client.join(`user:${payload.sub}`);
        }
      }
    } catch {
      // Public sportsbook spectators connect without auth
    }
  }

  handleDisconnect(_client: Socket) {
    // Cleanup handled by Socket.IO
  }

  @SubscribeMessage('subscribe:event')
  async handleSubscribeEvent(client: Socket, eventId: string) {
    if (typeof eventId === 'string' && eventId.length > 0) {
      await client.join(`event:${eventId}`);
    }
  }

  emitOddsUpdated(payload: {
    eventId: string;
    marketId: string;
    selectionId: string;
    previousOddsScaled: number;
    newOddsScaled: number;
    timestamp: string;
  }) {
    if (!this.server) return;
    this.server.emit('odds:updated', payload);
    this.server.to(`event:${payload.eventId}`).emit('odds:updated', payload);
  }

  emitMarketStatus(payload: { eventId: string; marketId: string; status: string }) {
    if (!this.server) return;
    this.server.emit('market:status', payload);
  }

  emitMatchScore(payload: {
    eventId: string;
    homeScore: number;
    awayScore: number;
    matchMinute?: number | null;
    period?: string | null;
    status: string;
  }) {
    if (!this.server) return;
    this.server.emit('match:score', payload);
  }

  emitWalletUpdated(userId: string, wallet: Record<string, unknown>) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit('wallet:updated', wallet);
  }

  emitBetSettled(userId: string, payload: Record<string, unknown>) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit('bet:settled', payload);
  }

  emitNotification(userId: string, notification: Record<string, unknown>) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }
}
