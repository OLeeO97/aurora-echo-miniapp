import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../prisma.service';

interface WechatSession {
  openid?: string;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async wechatLogin(code: string): Promise<{ token: string; userId: string }> {
    const appid = this.config.get<string>('WECHAT_APPID');
    const secret = this.config.get<string>('WECHAT_SECRET');
    if (!appid || !secret || secret.startsWith('replace-with')) {
      throw new UnauthorizedException('WECHAT_SECRET 未配置');
    }

    const { data } = await axios.get<WechatSession>(
      'https://api.weixin.qq.com/sns/jscode2session',
      {
        params: { appid, secret, js_code: code, grant_type: 'authorization_code' },
      },
    );
    if (!data.openid) {
      throw new UnauthorizedException(data.errmsg ?? '微信登录失败');
    }

    let identity = await this.prisma.userIdentity.findUnique({
      where: {
        provider_providerUid: {
          provider: 'wechat',
          providerUid: data.openid,
        },
      },
    });

    if (!identity) {
      const user = await this.prisma.user.create({
        data: {
          identities: {
            create: { provider: 'wechat', providerUid: data.openid },
          },
          config: { create: {} },
        },
      });
      identity = {
        userId: user.id,
        provider: 'wechat',
        providerUid: data.openid,
        createdAt: new Date(),
      };
    } else {
      await this.prisma.userConfig.upsert({
        where: { userId: identity.userId },
        create: { userId: identity.userId },
        update: {},
      });
    }

    return {
      token: this.jwt.sign({ sub: identity.userId }),
      userId: identity.userId,
    };
  }
}
