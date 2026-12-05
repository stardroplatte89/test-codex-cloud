import { expect, test } from '@playwright/test';

const landscapeViewports = [
  { width: 1920, height: 1080 },
  { width: 844, height: 390 },
];

for (const viewport of landscapeViewports) {
  test(`renders the camp and connects to the API at ${viewport.width}×${viewport.height}`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(viewport);
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: '공동체 생존' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('서버 연결됨');
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('width', '640');
    await expect(canvas).toHaveAttribute('height', '360');
    await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => {
      const context = element.getContext('2d');
      if (!context) return false;
      const sky = context.getImageData(10, 10, 1, 1).data;
      const snow = context.getImageData(10, 225, 1, 1).data;
      return sky[3] === 255 && snow[3] === 255 && sky[0] !== snow[0];
    })).toBe(true);
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('The Phaser canvas has no bounds.');
    expect(bounds.width / bounds.height).toBeCloseTo(16 / 9, 1);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
  });
}

test('shows the rotation hint in portrait and restores the canvas in landscape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const hint = page.getByText('기기를 가로로 돌려 게임 화면을 보세요.');
  await expect(hint).toBeVisible();
  await expect(page.locator('canvas')).toBeHidden();

  await page.setViewportSize({ width: 844, height: 390 });
  await expect(hint).toBeHidden();
  await expect(page.locator('canvas')).toBeVisible();
});

test('reports a failed health request', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.route('**/api/health', (route) => route.fulfill({ status: 503 }));
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('서버 연결을 확인할 수 없음');
});
