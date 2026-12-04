import { test, expect, Page } from '@playwright/test';

async function registerUser(page: Page, name: string, email: string, role: 'LENDER' | 'BORROWER') {
  await page.goto('/register');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('radio', { name: role === 'LENDER' ? /Lender/ : /Borrower/ }).check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/loans$/);
  await expect(page.getByRole('heading', { name: 'Loans', exact: true })).toBeVisible();
}

test('two independent lender-borrower pairs complete registration through payoff against live API', async ({ browser }) => {
  const runId = Date.now();

  // Pair 1: includes rejection, partial confirmation, status filter, and full payoff
  const lender1Email = `lender1-${runId}@example.test`;
  const borrower1Email = `borrower1-${runId}@example.test`;

  const lender1Ctx = await browser.newContext();
  const borrower1Ctx = await browser.newContext();
  const lender1 = await lender1Ctx.newPage();
  const borrower1 = await borrower1Ctx.newPage();

  await registerUser(lender1, 'Lena Lender', lender1Email, 'LENDER');
  await registerUser(borrower1, 'Ben Borrower', borrower1Email, 'BORROWER');

  // Lender 1 creates $1,000.00 loan
  await lender1.getByRole('button', { name: 'New loan' }).click();
  await lender1.getByLabel('Borrower (search or email)').fill(borrower1Email);
  await lender1.getByLabel('Principal').fill('1000.00');
  await lender1.getByLabel('Purpose').fill('Equipment Bridge');
  await lender1.getByRole('button', { name: 'Create loan' }).click();

  await expect(lender1).toHaveURL(/\/loans\/\d+$/);
  await expect(lender1.getByText('$1,000.00').first()).toBeVisible();
  const loanUrl = new URL(lender1.url()).pathname;

  // Borrower 1 opens loan and submits 250.00
  await borrower1.reload();
  await borrower1.getByRole('link', { name: 'View details' }).first().click();
  await expect(borrower1).toHaveURL(new RegExp(`${loanUrl}$`));

  await borrower1.getByLabel('Amount').fill('250.00');
  await borrower1.getByLabel('Reference (optional)').fill('Transfer 1');
  await borrower1.getByRole('button', { name: 'Submit repayment' }).click();
  await expect(borrower1.getByText('Repayment pending review')).toBeVisible();

  // Lender 1 rejects first repayment
  await lender1.reload();
  await lender1.getByRole('button', { name: 'Reject' }).click();
  await expect(lender1.getByText('Rejected')).toBeVisible();

  // Borrower 1 resubmits 250.00 and Lender 1 confirms
  await borrower1.reload();
  await borrower1.getByLabel('Amount').fill('250.00');
  await borrower1.getByLabel('Reference (optional)').fill('Transfer 2');
  await borrower1.getByRole('button', { name: 'Submit repayment' }).click();
  await expect(borrower1.getByText('Repayment pending review')).toBeVisible();

  await lender1.reload();
  await lender1.getByRole('button', { name: 'Confirm repayment' }).click();
  await expect(lender1.getByText('$750.00').first()).toBeVisible();

  // Borrower 1 sees 750.00 remaining and submits final 750.00
  await borrower1.reload();
  await expect(borrower1.getByText('$750.00').first()).toBeVisible();
  await borrower1.getByLabel('Amount').fill('750.00');
  await borrower1.getByLabel('Reference (optional)').fill('Final payoff');
  await borrower1.getByRole('button', { name: 'Submit repayment' }).click();

  // Lender 1 confirms final payoff
  await lender1.reload();
  await lender1.getByRole('button', { name: 'Confirm repayment' }).click();
  await expect(lender1.getByText('$0.00').first()).toBeVisible();
  await expect(lender1.getByText('Repaid').first()).toBeVisible();

  // Borrower 1 sees Repaid status and no repayment form
  await borrower1.reload();
  await expect(borrower1.getByText('$0.00').first()).toBeVisible();
  await expect(borrower1.getByText('Repaid').first()).toBeVisible();
  await expect(borrower1.getByRole('button', { name: 'Submit repayment' })).toHaveCount(0);

  // Status filter verification (FR-08)
  await lender1.getByRole('link', { name: 'Back to loans' }).click();
  await lender1.getByRole('tab', { name: 'Active' }).click();
  await expect(lender1.getByText('No loans found')).toBeVisible();
  await lender1.getByRole('tab', { name: 'Repaid' }).click();
  await expect(lender1.getByText('Equipment Bridge')).toBeVisible();

  await lender1Ctx.close();
  await borrower1Ctx.close();

  // Pair 2: isolated second pair
  const lender2Email = `lender2-${runId}@example.test`;
  const borrower2Email = `borrower2-${runId}@example.test`;

  const lender2Ctx = await browser.newContext();
  const borrower2Ctx = await browser.newContext();
  const lender2 = await lender2Ctx.newPage();
  const borrower2 = await borrower2Ctx.newPage();

  await registerUser(lender2, 'Maya Lender', lender2Email, 'LENDER');
  await registerUser(borrower2, 'Sam Borrower', borrower2Email, 'BORROWER');

  await expect(lender2.getByText('Equipment Bridge')).toHaveCount(0);

  await lender2.getByRole('button', { name: 'New loan' }).click();
  await lender2.getByLabel('Borrower (search or email)').fill(borrower2Email);
  await lender2.getByLabel('Principal').fill('500.00');
  await lender2.getByLabel('Purpose').fill('Studio Gear');
  await lender2.getByRole('button', { name: 'Create loan' }).click();
  await expect(lender2.getByText('$500.00').first()).toBeVisible();

  await borrower2.reload();
  await borrower2.getByRole('link', { name: 'View details' }).first().click();
  await borrower2.getByLabel('Amount').fill('500.00');
  await borrower2.getByRole('button', { name: 'Submit repayment' }).click();

  await lender2.reload();
  await lender2.getByRole('button', { name: 'Confirm repayment' }).click();
  await expect(lender2.getByText('$0.00').first()).toBeVisible();
  await expect(lender2.getByText('Repaid').first()).toBeVisible();

  await lender2Ctx.close();
  await borrower2Ctx.close();
});

test('lender can search borrower and both roles can post and accept marketplace listings with interest', async ({ browser }) => {
  const runId = Date.now();
  const lenderEmail = `mlender-${runId}@example.test`;
  const borrowerEmail = `mborrower-${runId}@example.test`;

  const lenderCtx = await browser.newContext();
  const borrowerCtx = await browser.newContext();
  const lender = await lenderCtx.newPage();
  const borrower = await borrowerCtx.newPage();

  await registerUser(lender, 'Marcus Lender', lenderEmail, 'LENDER');
  await registerUser(borrower, 'Nina Searchable', borrowerEmail, 'BORROWER');

  // 1. Lender searches borrower by name in New loan form
  await lender.getByRole('button', { name: 'New loan' }).click();
  await lender.getByLabel('Borrower (search or email)').fill('Nina');
  await lender.getByRole('listbox', { name: 'Matching borrowers' }).getByText(borrowerEmail).click();
  await expect(lender.getByLabel('Borrower (search or email)')).toHaveValue(borrowerEmail);
  await lender.getByRole('button', { name: 'Cancel' }).click();

  // 2. Borrower posts a LEND_OFFER with 10% interest on $200 -> $220 total payable
  await borrower.getByRole('button', { name: 'Offer money to lend' }).click();
  await borrower.getByLabel('Amount').fill('200.00');
  await borrower.getByLabel('Interest (%)').fill('10.00');
  await borrower.getByLabel('Purpose / terms').fill('Peer lending offer');
  await borrower.getByRole('button', { name: 'Publish post' }).click();
  await expect(borrower.getByText('Peer lending offer')).toBeVisible();

  // 3. Lender sees borrower's offer and accepts it
  await lender.reload();
  await expect(lender.getByText('Peer lending offer')).toBeVisible();
  await lender.getByRole('button', { name: 'Accept offer' }).first().click();

  await expect(lender).toHaveURL(/\/loans\/\d+$/);
  await expect(lender.getByText('$220.00').first()).toBeVisible();

  // 4. Lender (as loan's borrower) submits $220.00 repayment, Borrower (as loan's lender) confirms
  await lender.getByLabel('Amount').fill('220.00');
  await lender.getByRole('button', { name: 'Submit repayment' }).click();
  await expect(lender.getByText('Repayment pending review')).toBeVisible();

  await borrower.reload();
  await borrower.getByRole('link', { name: 'View details' }).first().click();
  await borrower.getByRole('button', { name: 'Confirm repayment' }).click();
  await expect(borrower.getByText('$0.00').first()).toBeVisible();
  await expect(borrower.getByText('Repaid').first()).toBeVisible();

  await lenderCtx.close();
  await borrowerCtx.close();
});
