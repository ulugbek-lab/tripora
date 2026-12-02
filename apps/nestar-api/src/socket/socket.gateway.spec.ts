import { SocketGateway } from './socket.gateway';
import { AuthService } from '../components/auth/auth.service';
import { WebSocket } from 'ws';

describe('SocketGateway security', () => {
  const member = { _id: 'id', memberNick: 'tester', memberPhone: 'private', accessToken: 'private' };
  let gateway: SocketGateway;
  let auth: { verifyToken: jest.Mock };
  const client = () => ({ readyState: WebSocket.OPEN, close: jest.fn(), send: jest.fn() });
  beforeEach(() => {
    auth = { verifyToken: jest.fn().mockResolvedValue(member) };
    gateway = new SocketGateway(auth as unknown as AuthService);
  });
  it('rejects an invalid connection', async () => {
    auth.verifyToken.mockRejectedValue(new Error('invalid'));
    const socket = client();
    await gateway.handleConnection(socket as any, { url: '/?token=invalid' });
    expect(socket.close).toHaveBeenCalledWith(1008, 'Authentication required');
    expect(socket.send).not.toHaveBeenCalled();
  });
  it('does not broadcast to unauthenticated clients or expose private fields', async () => {
    const verified = client();
    const pending = client();
    gateway.server = { clients: new Set([verified, pending]) } as any;
    await gateway.handleConnection(verified as any, { url: '/?token=valid' });
    expect(pending.send).not.toHaveBeenCalled();
    verified.send.mockClear();
    await gateway.handleMessage(verified, 'hello');
    const event = JSON.parse(verified.send.mock.calls[0][0]);
    expect(event.text).toBe('hello');
    expect(event.memberData.memberPhone).toBeUndefined();
    expect(event.memberData.accessToken).toBeUndefined();
  });
  it('ignores messages from unverified clients', async () => {
    const socket = client();
    gateway.server = { clients: new Set([socket]) } as any;
    await gateway.handleMessage(socket, 'hello');
    expect(socket.send).not.toHaveBeenCalled();
  });
});
