import { expect, test } from '@playwright/test'

test('retries calculation after the optimizer fails to load', async ({ page }) => {
  await page.route('**/*.wasm', (route) => route.abort(), { times: 1 })
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()

  await page.getByLabel('Panel 1 label').fill('Edited side')
  await page.getByRole('button', { name: 'Calculate plan' }).click()
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
  await expect(page.getByLabel('Panel 1 label')).toHaveValue('Edited side')
})

test('identifies stock too narrow for the optimizer and accepts a corrected sheet', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
  await page.getByRole('button', { name: 'Add sheet' }).click()
  await page.getByLabel('Sheet 2 length').fill('48')
  const width = page.getByLabel('Sheet 2 width')
  await width.fill('1/4')
  const calculate = page.getByRole('button', { name: 'Calculate plan' })
  await calculate.click()
  await expect(page.getByRole('alert')).toHaveText(/Sheet 2: .*twice the saw kerf/)
  await width.fill('17/64')
  await calculate.click()
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
})
