import { test, expect, BrowserContext, Route } from '@playwright/test';

test('lender and borrower can follow a repayment through payoff', async ({ browser }) => {
  const lender = { id: 1, name: 'Lena Lender', email: 'lender@example.test', role: 'LENDER' };
  const borrower = { id: 2, name: 'Ben Borrower', email: 'borrower@example.test', role: 'BORROWER' };
  let loan: any = null;
  let repayments: any[] = [];
  const handler = async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    const auth = request.headers()['authorization'];
    const user = auth === 'Bearer lender-token' ? lender : borrower;
    const respond = (body: unknown, status = 200) => route.fulfill({ status, json: body });
    if (path === '/api/auth/login') {
      const isLender = request.postDataJSON().email === lender.email;
      return respond({ token: isLender ? 'lender-token' : 'borrower-token', user: isLender ? lender : borrower });
    }
    if (path === '/api/me') return respond(user);
    if (path === '/api/loans' && method === 'GET') return respond({ content: loan ? [loan] : [], page: 0, size: 20, totalPages: loan ? 1 : 0, totalElements: loan ? 1 : 0 });
    if (path === '/api/loans' && method === 'POST') {
      loan = { id: 1, lenderId: 1, lenderName: lender.name, borrowerId: 2, borrowerName: borrower.name, principal: 1000, confirmedAmount: 0, remainingBalance: 1000, purpose: 'Demo loan', status: 'ACTIVE', createdAt: new Date().toISOString() };
      return respond(loan, 201);
    }
    if (path === '/api/loans/1' && method === 'GET') return respond(loan);
    if (path === '/api/loans/1/repayments' && method === 'GET') return respond(repayments);
    if (path === '/api/loans/1/repayments' && method === 'POST') {
      repayments.push({ id: repayments.length + 1, ...request.postDataJSON(), status: 'PENDING', createdAt: new Date().toISOString(), confirmedAt: null });
      return respond(repayments[repayments.length - 1], 201);
    }
    const match = path.match(/^\/api\/loans\/1\/repayments\/(\d+)\/confirm$/);
    if (match) {
      const item = repayments.find(entry => entry.id === Number(match[1]));
      item.status = 'CONFIRMED'; item.confirmedAt = new Date().toISOString();
      loan.remainingBalance -= item.amount; loan.confirmedAmount += item.amount;
      if (loan.remainingBalance === 0) loan.status = 'PAID';
      return respond(item);
    }
    return respond({ error: 'Unexpected request' }, 404);
  };
  const configure = async (context: BrowserContext) => context.route('**/api/**', handler);
  const lenderContext = await browser.newContext();
  const borrowerContext = await browser.newContext();
  await configure(lenderContext); await configure(borrowerContext);
  const lenderPage = await lenderContext.newPage();
  const borrowerPage = await borrowerContext.newPage();
  const login = async (page: typeof lenderPage, email: string) => {
    await page.goto('/');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
    await expect(page.getByText('Your loans')).toBeVisible();
  };
  await login(lenderPage, lender.email);
  await lenderPage.getByRole('button', { name: 'Create a loan' }).click();
  await lenderPage.getByLabel('Borrower email').fill(borrower.email);
  await lenderPage.getByLabel('Principal amount').fill('1000');
  await lenderPage.getByLabel('Purpose').fill('Demo loan');
  await lenderPage.getByRole('button', { name: 'Create shared loan' }).click();
  await expect(lenderPage.getByText('Loan created and shared with the borrower.')).toBeVisible();
  await login(borrowerPage, borrower.email);
  await borrowerPage.getByRole('button', { name: /Demo loan/ }).click();
  await borrowerPage.getByLabel('Amount paid').fill('250');
  await borrowerPage.getByLabel('Reference (optional)').fill('Transfer 1');
  await borrowerPage.getByRole('button', { name: 'Submit repayment' }).click();
  await expect(borrowerPage.getByText('A repayment is awaiting the lender’s decision.')).toBeVisible();
  await lenderPage.getByRole('button', { name: 'Refresh loan' }).click();
  await lenderPage.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(lenderPage.locator('.detail-balance strong')).toHaveText('750.00');
  await borrowerPage.getByRole('button', { name: 'Refresh loan' }).click();
  await expect(borrowerPage.locator('.detail-balance strong')).toHaveText('750.00');
  await borrowerPage.getByLabel('Amount paid').fill('750');
  await borrowerPage.getByRole('button', { name: 'Submit repayment' }).click();
  await lenderPage.getByRole('button', { name: 'Refresh loan' }).click();
  await lenderPage.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(lenderPage.locator('.detail-balance strong')).toHaveText('0.00');
  await borrowerPage.getByRole('button', { name: 'Refresh loan' }).click();
  await expect(borrowerPage.locator('.detail-balance strong')).toHaveText('0.00');
  await expect(borrowerPage.getByLabel('Amount paid')).toHaveCount(0);
  await lenderContext.close(); await borrowerContext.close();
});
