import { test, expect, Page, Browser } from '@playwright/test';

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

async function createGroupAndGetCode(page: Page, groupName: string): Promise<string> {
  await page.getByRole('button', { name: 'Crea gruppo' }).first().click();
  await page.fill('input[placeholder="Es: Ufficio Marketing"]', groupName);
  await page.getByRole('button', { name: 'Crea', exact: true }).click();
  await page.click(`text=${groupName}`);
  await page.getByRole('button', { name: 'Membri' }).click();
  const code = await page.locator('code').first().textContent();
  return code!;
}

test.describe('Registrazione Caffe', () => {
  test('Registrare un caffe offerto', async ({ page, browser }) => {
    const user1Email = generateEmail();
    const user2Email = generateEmail();

    // User 1 crea gruppo
    await registerAndLogin(page, user1Email, 'Mario Rossi');
    const inviteCode = await createGroupAndGetCode(page, 'Gruppo Caffe Test');

    // User 2 si unisce
    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await registerAndLogin(page2, user2Email, 'Luigi Verdi');
    await page2.getByRole('button', { name: 'Unisciti a un gruppo' }).first().click();
    await page2.fill('input[placeholder="Es: ABC12345"]', inviteCode);
    await page2.locator('.fixed').getByRole('button', { name: 'Unisciti' }).click();
    await expect(page2.locator('text=Gruppo Caffe Test')).toBeVisible({ timeout: 5000 });
    await context2.close();

    // User 1 ricarica la pagina per vedere il nuovo membro, poi registra un caffe
    await page.reload();
    await page.getByRole('button', { name: '+ Registra Caffe' }).click();

    // Seleziona destinatario
    await page.selectOption('select', { label: 'Luigi Verdi' });
    await page.fill('input[type="number"]', '2');

    await page.locator('.fixed').getByRole('button', { name: 'Registra' }).click();

    // Verifica che il caffe sia stato registrato
    await expect(page.locator('text=Mario Rossi')).toBeVisible();
    await expect(page.locator('text=Luigi Verdi')).toBeVisible();
    await expect(page.locator('text=2 caffe')).toBeVisible();
  });

  test('Eliminare un caffe registrato', async ({ page, browser }) => {
    const user1Email = generateEmail();
    const user2Email = generateEmail();

    // Setup: crea gruppo con 2 utenti
    await registerAndLogin(page, user1Email, 'Anna Bianchi');
    const inviteCode = await createGroupAndGetCode(page, 'Gruppo Eliminazione');

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await registerAndLogin(page2, user2Email, 'Paolo Neri');
    await page2.getByRole('button', { name: 'Unisciti a un gruppo' }).first().click();
    await page2.fill('input[placeholder="Es: ABC12345"]', inviteCode);
    await page2.locator('.fixed').getByRole('button', { name: 'Unisciti' }).click();
    await context2.close();

    // Ricarica per vedere il nuovo membro e registra un caffe
    await page.reload();
    await page.getByRole('button', { name: '+ Registra Caffe' }).click();
    await page.selectOption('select', { label: 'Paolo Neri' });
    await page.locator('.fixed').getByRole('button', { name: 'Registra' }).click();

    // Attendi che il caffe sia visibile
    await expect(page.locator('text=Anna Bianchi')).toBeVisible();

    // Elimina il caffe
    await page.getByRole('button', { name: 'Elimina' }).first().click();

    // Conferma eliminazione nel modal
    await expect(page.locator('text=Conferma eliminazione')).toBeVisible();
    await page.locator('.fixed').getByRole('button', { name: 'Elimina' }).click();

    // Il caffe non dovrebbe piu essere visibile (o mostra messaggio vuoto)
    await expect(page.locator('text=Nessun caffe registrato')).toBeVisible({ timeout: 5000 });
  });

  test('Statistiche si aggiornano dopo registrazione caffe', async ({ page, browser }) => {
    const user1Email = generateEmail();
    const user2Email = generateEmail();

    // Setup
    await registerAndLogin(page, user1Email, 'Giulia Gialli');
    const inviteCode = await createGroupAndGetCode(page, 'Gruppo Statistiche');

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await registerAndLogin(page2, user2Email, 'Marco Blu');
    await page2.getByRole('button', { name: 'Unisciti a un gruppo' }).first().click();
    await page2.fill('input[placeholder="Es: ABC12345"]', inviteCode);
    await page2.locator('.fixed').getByRole('button', { name: 'Unisciti' }).click();
    await context2.close();

    // Ricarica per vedere il nuovo membro, poi registra caffe
    await page.reload();
    await page.getByRole('button', { name: '+ Registra Caffe' }).click();
    await page.selectOption('select', { label: 'Marco Blu' });
    await page.fill('input[type="number"]', '3');
    await page.locator('.fixed').getByRole('button', { name: 'Registra' }).click();

    // Vai alle statistiche
    await page.getByRole('button', { name: 'Statistiche' }).click();

    // Verifica statistiche
    await expect(page.locator('text=Classifica Offritori')).toBeVisible();
    await expect(page.locator('text=3 caffe')).toBeVisible();
    // Giulia Gialli appare nella classifica offritori
    await expect(page.getByText('Giulia Gialli').nth(1)).toBeVisible();
  });

  test('Bilancio membri mostra valori corretti', async ({ page, browser }) => {
    const user1Email = generateEmail();
    const user2Email = generateEmail();

    // Setup
    await registerAndLogin(page, user1Email, 'Sara Rosa');
    const inviteCode = await createGroupAndGetCode(page, 'Gruppo Bilancio');

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await registerAndLogin(page2, user2Email, 'Luca Viola');
    await page2.getByRole('button', { name: 'Unisciti a un gruppo' }).first().click();
    await page2.fill('input[placeholder="Es: ABC12345"]', inviteCode);
    await page2.locator('.fixed').getByRole('button', { name: 'Unisciti' }).click();
    await context2.close();

    // Ricarica per vedere il nuovo membro, User 1 offre 2 caffe
    await page.reload();
    await page.getByRole('button', { name: '+ Registra Caffe' }).click();
    await page.selectOption('select', { label: 'Luca Viola' });
    await page.fill('input[type="number"]', '2');
    await page.locator('.fixed').getByRole('button', { name: 'Registra' }).click();

    // Vai alle statistiche
    await page.getByRole('button', { name: 'Statistiche' }).click();

    // Sara dovrebbe avere bilancio +2 (ha offerto 2, ricevuto 0)
    await expect(page.locator('text=+2')).toBeVisible();

    // Luca dovrebbe avere bilancio -2 (ha offerto 0, ricevuto 2)
    await expect(page.locator('text=2 offerti, 0 ricevuti')).toBeVisible();
  });

  test('Summary cards mostrano dati corretti', async ({ page, browser }) => {
    const user1Email = generateEmail();
    const user2Email = generateEmail();

    // Setup
    await registerAndLogin(page, user1Email, 'Chiara Arancio');
    const inviteCode = await createGroupAndGetCode(page, 'Gruppo Summary');

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await registerAndLogin(page2, user2Email, 'Andrea Grigio');
    await page2.getByRole('button', { name: 'Unisciti a un gruppo' }).first().click();
    await page2.fill('input[placeholder="Es: ABC12345"]', inviteCode);
    await page2.locator('.fixed').getByRole('button', { name: 'Unisciti' }).click();
    await context2.close();

    // Ricarica per vedere il nuovo membro, poi registra 5 caffe
    await page.reload();
    await page.getByRole('button', { name: '+ Registra Caffe' }).click();
    await page.selectOption('select', { label: 'Andrea Grigio' });
    await page.fill('input[type="number"]', '5');
    await page.locator('.fixed').getByRole('button', { name: 'Registra' }).click();

    // Verifica summary cards
    await expect(page.locator('text=Caffe totali').locator('..').locator('text=5')).toBeVisible();
    await expect(page.locator('text=Membri').locator('..').locator('text=2')).toBeVisible();
  });
});
