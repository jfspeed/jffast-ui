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

import { expect, test } from '@playwright/test';

import { login } from './utils';

test.describe('组件示例计算样式冒烟', () => {
  test('结果块 BEM 样式在真实浏览器中生效', async ({ page }) => {
    await login(page);
    await page.goto('/demo/components');

    const title = page.locator('.result-block__title');
    const subtitle = page.locator('.result-block__subtitle');
    await expect(title).toBeVisible();
    await expect(subtitle).toBeVisible();

    const titleStyle = await title.evaluate((element) => {
      const style = getComputedStyle(element);
      return { fontSize: style.fontSize, color: style.color };
    });
    const subtitleStyle = await subtitle.evaluate((element) => {
      const style = getComputedStyle(element);
      return { fontSize: style.fontSize, color: style.color };
    });

    expect(titleStyle.fontSize).toBe('20px');
    expect(titleStyle.color).not.toBe('rgba(0, 0, 0, 0)');
    expect(subtitleStyle.fontSize).toBe('14px');
    expect(subtitleStyle.color).not.toBe('rgba(0, 0, 0, 0)');
    expect(subtitleStyle.color).not.toBe(titleStyle.color);
  });
});
