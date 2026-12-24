import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const password = 'EventTracker-test-2026';

async function createAccount(page: Page, name: string, role: 'Организатор' | 'Посетитель') {
  const email = `${randomUUID()}@example.test`;
  await page.goto('/register');
  await page.getByText(role, { exact: true }).click();
  await page.getByLabel('Имя и фамилия').fill(name);
  await page.getByLabel('Электронная почта').fill(email);
  await page.getByLabel('Пароль').fill(password);
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();
  return email;
}

function localTime(days: number) {
  const time = new Date(Date.now() + days * 86400000 + 4 * 3600000);
  return time.toISOString().slice(0, 16);
}

function expectSummary(page: Page, registered: number, present: number, share: number) {
  const summary = page.getByRole('region', { name: 'Посещаемость' });
  return expect(summary.locator('dd')).toHaveText([String(registered), String(present), `${share} %`]);
}

async function registerForEvent(page: Page, title: string) {
  await page.goto('/events');
  const event = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title }) });
  await event.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page.getByRole('heading', { name: 'Билет на мероприятие' })).toBeVisible();
}

test('организатор и посетители проходят от публикации события до выгрузки отчёта', async ({ browser, page }) => {
  await createAccount(page, 'Ирина Иванова', 'Организатор');
  const title = `Лекция ${randomUUID().slice(0, 8)}`;
  await page.getByRole('link', { name: 'Создать мероприятие' }).click();
  await page.getByLabel('Название').fill('Черновик');
  await page.getByLabel('Дата и время').fill(localTime(2));
  await page.getByLabel('Место проведения').fill('Зал А');
  await page.getByLabel('Описание').fill('Открытая лекция для посетителей.');
  await page.getByRole('button', { name: 'Сохранить черновик' }).click();
  await expect(page.getByText('Черновик', { exact: true }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Редактировать' }).click();
  await page.getByLabel('Название').fill(title);
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await page.getByRole('button', { name: 'Опубликовать' }).click();
  await expect(page.getByText('Опубликовано', { exact: true })).toBeVisible();
  await expectSummary(page, 0, 0, 0);

  const first = await browser.newContext();
  const second = await browser.newContext();
  try {
    const visitor = await first.newPage();
    await createAccount(visitor, 'Анна Петрова', 'Посетитель');
    await registerForEvent(visitor, title);
    const canvas = visitor.locator('.qr-frame canvas');
    await expect(canvas).toBeVisible();
    const qr = await canvas.evaluate(element => (element as HTMLCanvasElement).toDataURL('image/png'));
    const code = await visitor.locator('.ticket-code').textContent();
    await expect(visitor.locator('.ticket-code')).toHaveText(/^[0-9a-f-]{36}$/);
    const imageDownload = visitor.waitForEvent('download');
    await visitor.getByRole('button', { name: 'Скачать QR' }).click();
    const image = await imageDownload;
    expect(image.suggestedFilename()).toMatch(/eventtracker-ticket-\d+\.png/);
    const png = await readFile(await image.path());
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');

    const absent = await second.newPage();
    await createAccount(absent, 'Павел Смирнов', 'Посетитель');
    await registerForEvent(absent, title);
    await expectSummary(page, 2, 0, 0);

    await visitor.goto('/events');
    const card = visitor.getByRole('article').filter({ has: visitor.getByRole('heading', { name: title }) });
    await expect(card.getByRole('link', { name: 'Открыть билет' })).toBeVisible();
    await card.getByRole('link', { name: 'Открыть билет' }).click();
    await expect(visitor.locator('.ticket-code')).toHaveText(code ?? '');

    await page.getByLabel('Код билета').fill('некорректный код');
    await page.getByRole('button', { name: 'Отметить присутствие' }).click();
    await expect(page.getByText('Некорректный код билета')).toBeVisible();
    await page.evaluate((data) => {
      navigator.mediaDevices.getUserMedia = async () => {
        const image = new Image();
        image.src = data;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 640;
        const drawing = canvas.getContext('2d');
        if (!drawing) {
          throw new Error('Не удалось подготовить кадр камеры');
        }
        drawing.fillStyle = 'white';
        drawing.fillRect(0, 0, canvas.width, canvas.height);
        drawing.imageSmoothingEnabled = false;
        drawing.drawImage(image, 120, 120, 400, 400);
        const stream = canvas.captureStream(10);
        const timer = window.setInterval(() => {
          if (stream.getVideoTracks()[0].readyState === 'ended') {
            window.clearInterval(timer);
          } else {
            drawing.drawImage(image, 120, 120, 400, 400);
          }
        }, 100);
        return stream;
      };
    }, qr);
    await page.getByRole('button', { name: 'Сканировать камерой' }).click();
    await expect(page.getByText('Посетитель отмечен')).toBeVisible();
    await expectSummary(page, 2, 1, 50);

    await page.getByLabel('Код билета').fill(code ?? '');
    await page.getByRole('button', { name: 'Отметить присутствие' }).click();
    await expect(page.getByText('Билет уже отмечен')).toBeVisible();
    await page.getByRole('link', { name: 'Отчёт', exact: true }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Анна Петрова' })).toContainText('Присутствовал');
    await expect(page.getByRole('row').filter({ hasText: 'Павел Смирнов' })).toContainText('Не отмечен');

    await page.getByLabel('С даты и времени').fill(localTime(3));
    await page.getByRole('button', { name: 'Сформировать отчёт' }).click();
    await expect(page.getByText('Регистраций по выбранным условиям нет')).toBeVisible();
    await page.getByLabel('С даты и времени').fill(localTime(1));
    await page.getByLabel('До даты и времени').fill(localTime(3));
    await page.getByRole('button', { name: 'Сформировать отчёт' }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Анна Петрова' })).toBeVisible();

    const csvDownload = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать CSV' }).click();
    const csv = await csvDownload;
    expect(csv.suggestedFilename()).toBe('eventtracker-attendance.csv');
    const exported = await readFile(await csv.path(), 'utf8');
    expect(exported).toContain(title);
    expect(exported).toContain('Анна Петрова');
    expect(exported).toContain('Павел Смирнов');
  } finally {
    await first.close();
    await second.close();
  }
});

test('посетитель входит в аккаунт, сохраняет сессию и выходит', async ({ page }) => {
  const email = await createAccount(page, 'Виктор Смирнов', 'Посетитель');
  await page.reload();
  await expect(page.getByRole('link', { name: 'Мои билеты' })).toBeVisible();
  await page.goto('/organizer/reports');
  await expect(page).toHaveURL(/\/events$/);
  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page.getByRole('link', { name: 'Войти', exact: true })).toBeVisible();
  await page.goto('/tickets');
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel('Электронная почта').fill(email);
  await page.getByLabel('Пароль').fill('incorrect-password');
  await page.getByRole('button', { name: 'Войти в аккаунт' }).click();
  await expect(page.getByRole('alert')).toContainText('Проверьте почту и пароль');
  await page.getByLabel('Пароль').fill(password);
  await page.getByRole('button', { name: 'Войти в аккаунт' }).click();
  await expect(page.getByRole('link', { name: 'Мои билеты' })).toBeVisible();
});
