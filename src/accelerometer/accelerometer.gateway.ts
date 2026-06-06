import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';

import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

import { AccelerometerService } from './accelerometer.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class AccelerometerGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(AccelerometerGateway.name);

  private connectedDevices = new Map<string, string>();

  constructor(
    private readonly accelService: AccelerometerService,
  ) {}

  handleConnection(client: Socket) {
    this.logger.log(`Socket conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const deviceId = this.connectedDevices.get(client.id);

    this.logger.log(
      `Desconectado: ${deviceId ?? client.id}`,
    );

    this.connectedDevices.delete(client.id);
  }

  @SubscribeMessage('device:register')
  handleRegister(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { deviceId: string },
  ) {
    this.connectedDevices.set(
      client.id,
      payload.deviceId,
    );

    this.logger.log(
      `Registrado: ${payload.deviceId}`,
    );

    return {
      status: 'ok',
      deviceId: payload.deviceId,
    };
  }

  @SubscribeMessage('accel:data')
  async handleAccelData(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      x: number;
      y: number;
      z: number;
      timestamp: number;
    },
  ) {
    const deviceId =
      this.connectedDevices.get(client.id);

    if (!deviceId) {
      client.emit('error', {
        message: 'Dispositivo no registrado',
      });

      return;
    }

    const magnitude =
      await this.accelService.saveReading({
        deviceId,
        ...data,
      });

    const threshold =
      this.accelService.getThreshold();

    if (magnitude >= threshold) {
      const alert = {
        deviceId,
        magnitude,
        threshold,
        timestamp: Date.now(),
        level: 'HIGH',
      };

      this.logger.warn(
        `ALERTA SISMICA -> ${JSON.stringify(alert)}`,
      );

      this.server.emit(
        'seismic:alert',
        alert,
      );
    }

    this.server.emit(
      'seismic:data',
      {
        deviceId,
        x: data.x,
        y: data.y,
        z: data.z,
        magnitude,
        timestamp: data.timestamp,
      },
    );

    return {
      status: 'received',
    };
  }
}