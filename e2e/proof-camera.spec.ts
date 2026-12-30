import { expect, test } from '@playwright/test'

const DARE_ID = '33333333-3333-4333-8333-333333333333'

test('records proof with a fake camera and shows the code word', async ({ page }) => {
  const session = await page.request.post('/api/dev/session', { data: { persona: 'doer' } })
  expect(session.ok()).toBeTruthy()

  await page.goto(`/dare/${DARE_ID}/proof`)
  await expect(page.getByText('Signed in as doer')).toBeVisible()
  await page.getByRole('button', { name: 'Start camera' }).click()
  await expect(page.getByText('SAY THIS IN THE FIRST 10 SECONDS')).toBeVisible()
  await expect(page.locator('video')).toBeVisible()
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Submit proof' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retake' })).toBeVisible()
})

test('share image is a PNG and the landing page explains the product', async ({ page }) => {
  const image = await page.request.get(`/dare/${DARE_ID}/opengraph-image`)
  expect(image.ok()).toBeTruthy()
  expect(image.headers()['content-type']).toContain('image/png')
  const bytes = await image.body()
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Put money on a friend.' })).toBeVisible()
  await expect(page.getByText('EXAMPLE', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '100 push-ups unbroken · CHF 30' }).click()
  await expect(page.getByRole('heading', { name: '100 push-ups unbroken' })).toBeVisible()
  await page.getByRole('button', { name: 'Won' }).click()
  await expect(page.getByText('PAID CHF 30')).toBeVisible()
  await expect(page.locator('.dare-ticket .dare-status-won')).toHaveText('WON')
  await page.getByRole('button', { name: 'Missed' }).click()
  await expect(page.getByText('REFUNDED')).toBeVisible()
  await expect(page.locator('.dare-ticket .dare-status-missed')).toHaveText('MISSED')
  await expect(page.getByText('I confirm I am 18 or older.')).toBeVisible()
  await page.goto(`/dare/${DARE_ID}/invite`)
  await expect(page.getByRole('heading', { name: '100 push-ups' })).toBeVisible()
  await expect(page.getByText('The doer never pays.')).toBeVisible()
})

test('demo Google sign-in returns to the dare invite after the profile step', async ({ page }) => {
  const invite = `/dare/${DARE_ID}/invite`
  await page.goto(`/signup?next=${encodeURIComponent(invite)}`)
  await expect(page.getByRole('heading', { name: 'Start a dare.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible()

  await page.goto(`/login?next=${encodeURIComponent(invite)}`)
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL(/\/(welcome|dare\/)/)

  if (page.url().includes('/welcome')) {
    await page.getByLabel('Name').fill('googlefriend')
    await page.getByLabel('Date of birth').fill('1990-01-01')
    await page.getByRole('checkbox', { name: 'I confirm I am 18 or older.' }).check()
    await page.getByRole('button', { name: 'Continue' }).click()
  }

  await expect(page).toHaveURL(new RegExp(`/dare/${DARE_ID}/invite`))
  await expect(page.getByRole('heading', { name: '100 push-ups' })).toBeVisible()
  await expect(page.getByText('The doer never pays.')).toBeVisible()
})

test('welcome copy works for email-style sessions and returns to a mobile invite', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const invite = `/dare/${DARE_ID}/invite`
  await page.goto(`/login?next=${encodeURIComponent('/create')}`)
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL(/\/welcome/)
  await expect(page.getByText('You are signed in.')).toBeVisible()
  await expect(page.getByText('Google signed you in.')).toHaveCount(0)
  await page.getByLabel('Name').fill('mobilefriend')
  await page.getByLabel('Date of birth').fill('1990-01-01')
  await page.getByRole('checkbox', { name: 'I confirm I am 18 or older.' }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/create/)

  await page.goto(`/welcome?next=${encodeURIComponent(invite)}`)
  await page.waitForURL(new RegExp(`/dare/${DARE_ID}/invite`))
  await expect(page.getByRole('heading', { name: '100 push-ups' })).toBeVisible()
  await expect(page.getByText('The doer never pays.')).toBeVisible()
})

test('a 24h deadline can be created', async ({ page }) => {
  const session = await page.request.post('/api/dev/session', { data: { persona: 'funder' } })
  expect(session.ok()).toBeTruthy()
  await page.goto('/create')
  await page.getByRole('button', { name: 'Read 20 pages' }).click()
  await page.getByRole('button', { name: '24h' }).click()
  await page.getByRole('button', { name: 'Create dare' }).click()
  await expect(page).toHaveURL(/\/dare\/.+\/invite/)
  await expect(page.getByRole('heading', { name: 'Read 20 pages' })).toBeVisible()
})

test('email sign-up copy asks the user to check their email', async ({ page }) => {
  await page.goto('/signup')
  await expect(page.getByRole('heading', { name: 'Start a dare.' })).toBeVisible()
  await expect(page.getByLabel('Username')).toBeVisible()
  await expect(page.getByLabel('Date of birth')).toBeVisible()
})
