import { expect, test, type Page } from '@playwright/test';

const baseURL = 'http://127.0.0.1:8123';
const password = 'BrowserPass123!';

async function signIn(page: Page, email: string): Promise<void> {
    await page.goto(`${baseURL}/login`);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(fits).toBe(true);
}

test('registers, approves, books, assigns, completes, and shows booking history on mobile', async ({ browser, page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });

    const adminContext = await browser.newContext();
    const staffContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    const staffPage = await staffContext.newPage();
    const customerName = 'Browser Customer';
    const customerEmail = `customer-${Date.now()}@example.com`;
    const vehiclePlate = 'E2E 1234';

    try {
        await page.goto(`${baseURL}/register`);
        await page.getByLabel('Name').fill(customerName);
        await page.getByLabel('Email address').fill(customerEmail);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByLabel('Confirm password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Create account' }).click();
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByText('Your account was submitted and is waiting for admin approval.')).toBeVisible();

        await signIn(page, customerEmail);
        await expect(page.getByText('Your account is waiting for admin approval.')).toBeVisible();

        await signIn(adminPage, 'admin@example.test');
        await expect(adminPage).toHaveURL(/\/dashboard$/);
        await adminPage.goto(`${baseURL}/admin/registrations`);
        const registration = adminPage.getByRole('row').filter({ hasText: customerEmail });
        await registration.getByRole('button', { name: 'Approve' }).click();
        await expect(adminPage.getByRole('status')).toContainText(`${customerName}'s account was approved.`);

        await signIn(page, customerEmail);
        await expect(page).toHaveURL(/\/customer-portal/);
        await page.goto(`${baseURL}/customer-portal?section=book`);
        await expect(page.getByRole('heading', { name: 'Book a wash' })).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await page.getByLabel('Phone number').fill('09171234567');
        await page.getByLabel('Vehicle category').selectOption('car');
        const packageSelect = page.getByLabel('Wash package');
        const packageValue = await packageSelect.locator('option').filter({ hasText: 'E2E Express' }).getAttribute('value');
        if (!packageValue) {
            throw new Error('The E2E wash package is missing from the customer booking form.');
        }
        await packageSelect.selectOption(packageValue);
        await page.getByLabel('Vehicle type').fill('Sedan');
        await page.getByLabel('Plate number').fill(vehiclePlate);

        const appointment = new Date(Date.now() + 36 * 60 * 60 * 1000);
        const localAppointment = new Date(appointment.getTime() - appointment.getTimezoneOffset() * 60_000)
            .toISOString()
            .slice(0, 16);
        await page.getByLabel('Appointment date and time').fill(localAppointment);
        await page.getByRole('button', { name: 'Confirm booking' }).click();
        await expect(page.getByRole('status')).toContainText('Your wash appointment has been booked.');

        await adminPage.goto(`${baseURL}/service-jobs`);
        const jobRow = adminPage.getByRole('row').filter({ hasText: vehiclePlate });
        const washerSelect = adminPage.getByLabel(`Assign washer for ${vehiclePlate}`);
        const washerValue = await washerSelect.locator('option').filter({ hasText: 'E2E Washer' }).getAttribute('value');
        if (!washerValue) {
            throw new Error('The available E2E washer is missing from the assignment list.');
        }
        await washerSelect.selectOption(washerValue);
        await jobRow.getByRole('button', { name: 'Assign' }).click();
        await expect(jobRow).toContainText('E2E Washer');

        await signIn(staffPage, 'staff@example.test');
        await expect(staffPage).toHaveURL(/\/staff-portal$/);
        const pendingBooking = staffPage
            .getByRole('article')
            .filter({ hasText: vehiclePlate })
            .filter({ has: staffPage.getByRole('button', { name: 'Mark in progress' }) });
        await expect(pendingBooking).toContainText('pending');
        await pendingBooking.getByRole('button', { name: 'Mark in progress' }).click();

        const inProgressBooking = staffPage
            .getByRole('article')
            .filter({ hasText: vehiclePlate })
            .filter({ has: staffPage.getByRole('button', { name: 'Mark completed' }) });
        await expect(inProgressBooking).toContainText('in progress');
        await inProgressBooking.getByRole('button', { name: 'Mark completed' }).click();

        await page.goto(`${baseURL}/customer-portal?section=appointments`);
        await expect(page.getByRole('article').filter({ hasText: vehiclePlate })).toHaveCount(0);
        await page.goto(`${baseURL}/customer-portal?section=history`);
        const historyItem = page.getByRole('article').filter({ hasText: vehiclePlate });
        await expect(historyItem).toContainText('completed');
        await expectNoHorizontalOverflow(page);
    } finally {
        await Promise.all([adminContext.close(), staffContext.close()]);
    }
});

test('shows registration validation errors without overflowing a mobile screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseURL}/register`);
    await expectNoHorizontalOverflow(page);

    await page.getByLabel('Name').fill('Validation Customer');
    await page.getByLabel('Email address').fill(`validation-${Date.now()}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill('DifferentPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('The password field confirmation does not match.')).toBeVisible();
    await expectNoHorizontalOverflow(page);
});
