import { test, expect } from '@playwright/test';

// Helper to generate unique email for each test
const generateEmail = () => `test${Date.now()}@example.com`;

test.describe('Autenticazione', () => {
  test('Homepage carica correttamente', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=Caffe Tracker')).toBeVisible();
    await expect(page.locator('text=Tieni traccia dei caffe offerti')).toBeVisible();
  });

  test('Pagina login carica correttamente', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Accedi' })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('Pagina registrazione carica correttamente', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('text=Crea un account')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Il tuo nome"]')).toBeVisible();
  });

  test('Registrazione nuovo utente', async ({ page }) => {
    const email = generateEmail();

    await page.goto('/register');

    await page.fill('input[placeholder="Il tuo nome"]', 'Test User');
    await page.fill('input[type="email"]', email);
    await page.fill('input[placeholder="Minimo 6 caratteri"]', 'password123');
    await page.fill('input[placeholder="Ripeti la password"]', 'password123');

    await page.click('button[type="submit"]');

    // Dovrebbe reindirizzare alla dashboard dopo la registrazione
    await expect(page).toHaveURL('/dashboard', { timeout: 10000 });
    await expect(page.locator('text=I tuoi Gruppi Caffe')).toBeVisible();
  });

  test('Login utente esistente', async ({ page }) => {
    const email = generateEmail();

    // Prima registra l'utente
    await page.goto('/register');
    await page.fill('input[placeholder="Il tuo nome"]', 'Test User');
    await page.fill('input[type="email"]', email);
    await page.fill('input[placeholder="Minimo 6 caratteri"]', 'password123');
    await page.fill('input[placeholder="Ripeti la password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard', { timeout: 10000 });

    // Logout (vai alla home)
    await page.goto('/');

    // Ora fai login
    await page.goto('/login');
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/dashboard', { timeout: 10000 });
  });

  test('Errore login con credenziali errate', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[type="email"]', 'nonexistent@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Dovrebbe mostrare un errore
    await expect(page.locator('text=Utente non trovato')).toBeVisible({ timeout: 5000 });
  });

  test('Errore registrazione password non coincidenti', async ({ page }) => {
    await page.goto('/register');

    await page.fill('input[placeholder="Il tuo nome"]', 'Test User');
    await page.fill('input[type="email"]', generateEmail());
    await page.fill('input[placeholder="Minimo 6 caratteri"]', 'password123');
    await page.fill('input[placeholder="Ripeti la password"]', 'differentpassword');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Le password non coincidono')).toBeVisible();
  });

  test('Redirect a login se non autenticato', async ({ page }) => {
    await page.goto('/dashboard');

    // Dovrebbe reindirizzare al login
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});
