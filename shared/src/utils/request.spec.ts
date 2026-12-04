/*
 * Copyright 2024-2026 jffast
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { AxiosError, AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApiResult } from './request';

const mocks = vi.hoisted(() => {
  const service = {
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  };
  return {
    service,
    create: vi.fn(() => service),
    messageError: vi.fn(),
    logout: vi.fn(() => Promise.resolve()),
    replace: vi.fn(),
  };
});

vi.mock('axios', () => ({ default: { create: mocks.create } }));
vi.mock('tdesign-vue-next', () => ({ MessagePlugin: { error: mocks.messageError } }));
vi.mock('@/runtime', () => ({
  requireRouter: () => ({
    currentRoute: { value: { path: '/system/post', fullPath: '/system/post' } },
    replace: mocks.replace,
  }),
}));
vi.mock('@/store', () => ({ useUserStore: () => ({ logout: mocks.logout }) }));

import { http, request } from './request';

type Fulfilled = (response: AxiosResponse<ApiResult>) => unknown;
type Rejected = (error: AxiosError) => unknown;
const fulfilled = mocks.service.interceptors.response.use.mock.calls[0][0] as Fulfilled;
const rejected = mocks.service.interceptors.response.use.mock.calls[0][1] as Rejected;

function successResponse(data: unknown, responseType?: string): AxiosResponse<ApiResult> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: {}, responseType },
  } as unknown as AxiosResponse<ApiResult>;
}

function httpError(status: number, data: unknown, message = `Status:${status}`): AxiosError {
  return {
    message,
    response: { status, data, statusText: String(status), headers: {}, config: { headers: {} } },
  } as unknown as AxiosError;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(10_000);
  vi.clearAllMocks();
  localStorage.clear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await vi.advanceTimersByTimeAsync(1_000);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('request 会话失效', () => {
  it('http 401 清理会话并跳登录，不误报权限不足', async () => {
    await expect(rejected(httpError(401, { message: 'Unauthorized' }))).rejects.toMatchObject({
      response: { status: 401 },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(mocks.messageError).toHaveBeenCalledWith('登录已失效，请重新登录');
    expect(mocks.messageError).not.toHaveBeenCalledWith(expect.stringContaining('权限'));
    expect(mocks.logout).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith({
      path: '/login',
      query: { redirect: expect.any(String) },
    });
  });

  it.each([401, 40101, 40102])('http 200 业务码 %i 同样清理会话', async (code) => {
    const body = { code, message: '会话失效' };
    await expect(fulfilled(successResponse(body))).rejects.toBe(body);
    await vi.advanceTimersByTimeAsync(0);

    expect(mocks.messageError).toHaveBeenCalledWith('会话失效');
    expect(mocks.logout).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });

  it('silent 业务 401 不弹 toast，但仍清理会话', async () => {
    const body = { code: 40101, message: '令牌过期' };
    const response = successResponse(body);
    response.config.headers['X-Silent-Error'] = 'true';

    await expect(fulfilled(response)).rejects.toBe(body);
    await vi.advanceTimersByTimeAsync(0);

    expect(mocks.messageError).not.toHaveBeenCalled();
    expect(mocks.logout).toHaveBeenCalledTimes(1);
  });
});

describe('request Blob 契约', () => {
  it('有效二进制 Blob 原样返回，不按业务 JSON 解析', async () => {
    const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
    await expect(fulfilled(successResponse(blob, 'blob'))).resolves.toBe(blob);
    expect(mocks.messageError).not.toHaveBeenCalled();
  });

  it('http 200 的 Blob 业务错误按 silent 标记拒绝且不弹 toast', async () => {
    const body = { code: 500, message: '导出失败' };
    const blob = new Blob([JSON.stringify(body)], { type: 'application/json' });
    const response = successResponse(blob, 'blob');
    response.config.headers['X-Silent-Error'] = 'true';

    await expect(fulfilled(response)).rejects.toEqual(body);
    expect(mocks.messageError).not.toHaveBeenCalled();
  });

  it('http 500 的 Blob 技术错误体折叠为安全消息', async () => {
    const blob = new Blob(
      [JSON.stringify({ message: 'java.lang.NullPointerException at cn.jfspeed.Demo.run(Demo.java:12)' })],
      { type: 'application/json' },
    );

    await expect(rejected(httpError(500, blob))).rejects.toMatchObject({ response: { status: 500 } });
    expect(mocks.messageError).toHaveBeenCalledWith('服务器繁忙，请稍后重试');
  });

  it('download 用有效 Blob 创建并释放 ObjectURL，且移除临时链接', async () => {
    const blob = new Blob(['report'], { type: 'text/plain' });
    mocks.service.get.mockResolvedValue(blob);
    const createObjectURL = vi.fn(() => 'blob:download-url');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await expect(http.download('/report', { page: 1 }, 'report.txt')).resolves.toBe(blob);

    expect(mocks.service.get).toHaveBeenCalledWith('/report', {
      params: { page: 1 },
      responseType: 'blob',
    });
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:download-url');
    vi.unstubAllGlobals();
  });
});

describe('request HTTP 错误消息', () => {
  it('403 缺少业务消息时使用权限不足的安全默认文案', async () => {
    await expect(rejected(httpError(403, {}))).rejects.toMatchObject({ response: { status: 403 } });
    expect(mocks.messageError).toHaveBeenCalledWith('权限不足，无法执行此操作！');
  });

  it('500 的 SQL/堆栈原文不透出', async () => {
    await expect(
      rejected(httpError(500, { message: 'SQL: select * from sys_user; nested exception is RuntimeException' })),
    ).rejects.toMatchObject({ response: { status: 500 } });
    expect(mocks.messageError).toHaveBeenCalledWith('服务器繁忙，请稍后重试');
  });

  it('500 的短安全业务消息可原样展示', async () => {
    await expect(rejected(httpError(500, { message: '系统异常，请联系管理员' }))).rejects.toMatchObject({
      response: { status: 500 },
    });
    expect(mocks.messageError).toHaveBeenCalledWith('系统异常，请联系管理员');
  });

  it('404 不弹全局错误，由调用方处理', async () => {
    await expect(rejected(httpError(404, { message: '不存在' }))).rejects.toMatchObject({
      response: { status: 404 },
    });
    expect(mocks.messageError).not.toHaveBeenCalled();
  });
});

describe('request 实例导出', () => {
  it('导出 axios.create 返回的实例', () => {
    expect(request).toBe(mocks.service);
  });
});
