import { JwtService } from '@nestjs/jwt';
import express, { type Response } from 'express';
import request from 'supertest';
import { ConfigService } from '@nestjs/config';
import { AuthService, SESSION_TTL_SECONDS } from './auth.service';
import { SpotifyAccessPolicy } from '@/domain/access/spotify-access.policy';
import { sessionJwtOptions } from '@/modules/auth.module';
import type { UserRepositoryPort } from '@/domain/repositories/user.repository.port';
import { User } from '@/domain/user/user.entity';
import { LoopbackServers } from '@/presentation/http/loopback.testing';

describe('AuthService cookie options', () => {
  const users: UserRepositoryPort = {
    findById: jest.fn(),
    findBySpotifyId: jest.fn(),
    upsertWithTokens: jest.fn(),
  } as never;

  const spotifyAuth = {
    getAuthorizationUrl: jest.fn(),
    exchangeCode: jest.fn(),
    getProfile: jest.fn(),
  };

  function service() {
    return new AuthService(
      spotifyAuth as never,
      users,
      { signAsync: jest.fn(), verifyAsync: jest.fn() } as unknown as JwtService,
      new SpotifyAccessPolicy(true, new Set()),
      new ConfigService({ SPOTIFY_CLIENT_ID: 'client-1' }),
    );
  }

  it('always sets Secure + HttpOnly session cookie flags', () => {
    expect(service().cookieOptions(1000)).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 1000,
    });
  });

  it('serializes the OAuth state and session cookies with secure host-only attributes', async () => {
    const auth = service();
    const app = express();
    app.get('/cookies', (_req, res) => {
      auth.setOAuthStateCookie(res, 'synthetic-state');
      auth.setSessionCookie(res, 'synthetic-session');
      res.sendStatus(204);
    });

    const servers = new LoopbackServers();
    try {
      const server = await servers.serve(app);
      const response = await request(server).get('/cookies').expect(204);
      const cookies = [response.headers['set-cookie']].flat();
      expect(cookies).toHaveLength(2);

      for (const [pair, maxAge] of [
        ['oauth_state=synthetic-state', 600],
        ['melofuse_session=synthetic-session', 604800],
      ] as const) {
        const cookie = cookies.find((value) => value.split(';')[0] === pair);
        const attributes = cookie
          ?.split(';')
          .slice(1)
          .map((value) => value.trim());
        expect(attributes).toEqual(
          expect.arrayContaining([
            'Secure',
            'HttpOnly',
            'SameSite=Lax',
            'Path=/',
            `Max-Age=${maxAge}`,
          ]),
        );
        expect(
          attributes?.map((value) => value.split('=')[0].toLowerCase()),
        ).not.toContain('domain');
      }
    } finally {
      await servers.closeAll();
    }
  });

  it('sets and clears session cookies with matching flags', () => {
    const auth = service();
    const cookie = jest.fn();
    const clearCookie = jest.fn();
    const res = { cookie, clearCookie } as unknown as Response;

    auth.setSessionCookie(res, 'token');
    auth.clearSessionCookie(res);

    expect(cookie).toHaveBeenCalledWith(
      'melofuse_session',
      'token',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      }),
    );
    expect(clearCookie).toHaveBeenCalledWith(
      'melofuse_session',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      }),
    );
  });

  it('uses one seven-day lifetime for the session cookie and JWT', async () => {
    const auth = service();
    const cookie = jest.fn<void, [string, string, Record<string, unknown>]>();
    auth.setSessionCookie({ cookie } as unknown as Response, 'token');

    const options = cookie.mock.calls[0][2];
    expect(SESSION_TTL_SECONDS).toBe(7 * 24 * 60 * 60);
    expect(options.maxAge).toBe(SESSION_TTL_SECONDS * 1000);
    expect(options).not.toHaveProperty('domain');

    const jwt = new JwtService(
      sessionJwtOptions(new ConfigService({ JWT_SECRET: 'x'.repeat(48) })),
    );
    const payload = jwt.decode<{ iat: number; exp: number }>(
      await jwt.signAsync({ sub: 'u1', spotifyId: 's1' }),
    );
    expect(payload.exp - payload.iat).toBe(SESSION_TTL_SECONDS);
  });

  it('consumes oauth state only once', () => {
    const auth = service();
    expect(auth.consumeOAuthState('abc')).toBe(true);
    expect(auth.consumeOAuthState('abc')).toBe(false);
    expect(auth.consumeOAuthState('')).toBe(false);
  });

  it('loads a user from a verified JWT payload', async () => {
    const user = User.create({
      id: 'u1',
      spotifyId: 's1',
      displayName: 'Camila',
    });
    (users.findById as jest.Mock).mockResolvedValue(user);
    const jwt = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn().mockResolvedValue({ sub: 'u1', spotifyId: 's1' }),
    };
    const auth = new AuthService(
      spotifyAuth as never,
      users,
      jwt as unknown as JwtService,
      new SpotifyAccessPolicy(true, new Set()),
      new ConfigService({ SPOTIFY_CLIENT_ID: 'client-1' }),
    );

    await expect(auth.getUserFromToken('tok')).resolves.toBe(user);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('tok', {
      algorithms: ['HS256'],
    });
  });
});
