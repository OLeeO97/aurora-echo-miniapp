import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();
  let status: jest.Mock;
  let json: jest.Mock;
  let host: ArgumentsHost;

  beforeEach(() => {
    status = jest.fn().mockReturnThis();
    json = jest.fn();
    host = {
      switchToHttp: () => ({
        getResponse: () => ({ status, json }),
        getRequest: () => ({ method: 'GET', url: '/test' }),
      }),
    } as any as ArgumentsHost;
  });

  it('HTTP异常返回对应状态码和消息', () => {
    filter.catch(new BadRequestException('内容不能为空'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    const body = json.mock.calls[0][0];
    expect(body.code).toBe(400);
    expect(body.message).toBe('内容不能为空');
    expect(body.path).toBe('/test');
    expect(body.timestamp).toBeDefined();
  });

  it('未知异常返回500和统一格式', () => {
    filter.catch(new Error('boom'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const body = json.mock.calls[0][0];
    expect(body.code).toBe(500);
    expect(body.message).toBe('服务器内部错误');
  });
});
