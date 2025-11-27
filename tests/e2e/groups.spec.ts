import { test, expect, Page } from '@playwright/test';

const generateEmail = () => `test${Date.now()}${Math.random().toString(36).slice(2)}@example.com`;

async function registerAndLogin(page: Page, email: string, name: string = 'Test User') {
  await page.goto('/register');
  await page.fill('input[placeholder="Il tuo nome"]', name);
  await page.fill('input[type="email"]', email);
  await page.fill('input[placeholder="Minimo 6 caratteri"]', 'password123');
  await page.fill('input[placeholder="Ripeti la password"]', 'password123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/dashboard', { timeout: 10000 });
}

test.describe('Gruppi Caffe', () => {
  test('Dashboard mostra messaggio quando non ci sono gruppi', async ({ page }) => {
    await registerAndLogin(page, generateEmail());
    await expect(page.locator('text=Nessun gruppo ancora')).toBeVisible();
    await expect(page.locator('text=Crea un nuovo gruppo')).toBeVisible();
  });

  test('Creazione nuovo gruppo', async ({ page }) => {
    await registerAndLogin(page, generateEmail());

    await page.getByRole('button', { name: 'Crea gruppo' }).first().click();
    await expect(page.locator('text=Crea nuovo gruppo')).toBeVisible();
    await page.fill('input[placeholder="Es: Ufficio Marketing"]', 'Gruppo Test');
    await page.fill('input[placeholder="Una breve descrizione"]', 'Descrizione di test');

    await page.getByRole('button', { name: 'Crea', exact: true }).click();

    await expect(page.locator('text=Gruppo Test')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Admin')).toBeVisible();
  });

  test('Accesso alla pagina del gruppo', async ({ page }) => {
    await registerAndLogin(page, generateEmail());

    await page.getByRole('button', { name: 'Crea gruppo' }).first().click();
    await page.fill('input[placeholder="Es: Ufficio Marketing"]', 'Gruppo Dettaglio');
    await page.getByRole('button', { name: 'Crea', exact: true }).click();

    await page.click('text=Gruppo Dettaglio');

    await expect(page).toHaveURL(/\/groups\//, { timeout: 5000 });
    await expect(page.locator('h1:has-text("Gruppo Dettaglio")')).toBeVisible();
  });

  test('Visualizzazione codice invito', async ({ page }) => {
    await registerAndLogin(page, generateEmail());

    await page.getByRole('button', { name: 'Crea gruppo' }).first().click();
    await page.fill('input[placeholder="Es: Ufficio Marketing"]', 'Gruppo Invito');
    await page.getByRole('button', { name: 'Crea', exact: true }).click();

    await page.click('text=Gruppo Invito');
    await expect(page).toHaveURL(/\/groups\//, { timeout: 5000 });

    await page.getByRole('button', { name: 'Membri' }).click();

    await expect(page.locator('text=Codice invito:')).toBeVisible();
    await expect(page.locator('code')).toBeVisible();
  });

  test('Unirsi a un gruppo con codice invito', async ({ page, browser }) => {
    const user1Email = generateEmail();
    const user2Email = generateEmail();

    // Utente 1 crea il gruppo
    await registerAndLogin(page, user1Email, 'User One');
    await page.getByRole('button', { name: 'Crea gruppo' }).first().click();
    await page.fill('input[placeholder="Es: Ufficio Marketing"]', 'Gruppo Condiviso');
    await page.getByRole('button', { name: 'Crea', exact: true }).click();

    // Vai al gruppo e ottieni il codice
    await page.click('text=Gruppo Condiviso');
    await page.getByRole('button', { name: 'Membri' }).click();

    const inviteCode = await page.locator('code').first().textContent();

    // Utente 2 in un nuovo context
    const context2 = await browser.newContext();
    const page2 = await context2.newPage();

    await registerAndLogin(page2, user2Email, 'User Two');

    // Apri modal e unisciti
    await page2.getByRole('button', { name: 'Unisciti a un gruppo' }).first().click();
    await page2.waitForSelector('input[placeholder="Es: ABC12345"]');
    await page2.fill('input[placeholder="Es: ABC12345"]', inviteCode!);

    // Click sul pulsante Unisciti dentro il modal
    await page2.locator('.fixed').getByRole('button', { name: 'Unisciti' }).click();

    await expect(page2.locator('text=Gruppo Condiviso')).toBeVisible({ timeout: 5000 });

    await context2.close();
  });

  test('Tab navigazione nel gruppo (Caffe, Statistiche, Membri)', async ({ page }) => {
    await registerAndLogin(page, generateEmail());

    await page.getByRole('button', { name: 'Crea gruppo' }).first().click();
    await page.fill('input[placeholder="Es: Ufficio Marketing"]', 'Gruppo Tabs');
    await page.getByRole('button', { name: 'Crea', exact: true }).click();
    await page.click('text=Gruppo Tabs');

    // Test tab Caffe (default) - usa exact match
    await expect(page.getByRole('button', { name: 'Caffe', exact: true })).toHaveClass(/border-amber-600/);

    // Test tab Statistiche
    await page.getByRole('button', { name: 'Statistiche' }).click();
    await expect(page.locator('text=Classifica Offritori')).toBeVisible();

    // Test tab Membri
    await page.getByRole('button', { name: 'Membri' }).click();
    await expect(page.locator('text=Membri del gruppo')).toBeVisible();
  });
});
