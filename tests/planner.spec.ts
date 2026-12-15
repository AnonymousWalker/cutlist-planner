import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
})

test('recalculates offline and reports unplaced panels', async ({ page, context }) => {
  await context.setOffline(true)
  await page.getByLabel('Panel 1 length').fill('100')
  await expect(page.getByRole('button', { name: 'Print plan' })).toBeDisabled()
  await page.getByRole('button', { name: 'Calculate plan' }).click()
  await expect(page.getByText('Incomplete · 2 unplaced').first()).toBeVisible()
  await page.getByRole('button', { name: 'Cut list' }).click()
  await expect(page.locator('.workspace tbody tr').first()).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper .warning').first()).toContainText('Side')
})

test('real solver switches between fewer cuts and less waste on identical stock', async ({
  page,
}) => {
  for (const i of [5, 4]) await page.getByLabel('Remove panel ' + i).click()
  const dimensions = [
    [9, 16, 3],
    [24, 7, 1],
    [21, 4, 3],
  ]
  for (const [i, values] of dimensions.entries()) {
    for (const [j, key] of ['length', 'width', 'quantity'].entries()) {
      await page.getByLabel('Panel ' + (i + 1) + ' ' + key).fill(String(values[j]))
    }
  }
  await page.getByLabel('Sheet 1 length').fill('48')
  await page.getByLabel('Sheet 1 width').fill('24')
  await page.getByLabel('Sheet 1 quantity').fill('3')
  await page.getByRole('button', { name: 'Calculate plan' }).click()
  await expect(page.getByText('All 7 panels placed')).toBeVisible()
  await expect(page.locator('.summary strong').last()).toHaveText('14')
  await page.getByRole('button', { name: 'Fewest cuts' }).click()
  await page.getByRole('button', { name: 'Calculate plan' }).click()
  await expect(page.locator('.summary strong').last()).toHaveText('13')
  await page.getByRole('button', { name: 'Cut list' }).click()
  const rows = page.locator('.workspace tbody tr')
  const firstSheet = await rows.count()
  await page.getByLabel('Next sheet').click()
  expect(firstSheet + (await rows.count())).toBe(13)
  await expect(page.getByText('Sheet 2 of 2', { exact: true })).toBeVisible()
})

test('fits desktop, tablet and phone viewports', async ({ page }) => {
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width)
  }
})

test('uses exact kerf, grain locks and one material for multiple stock sizes', async ({ page }) => {
  for (const i of [4, 3, 2, 1]) await page.getByLabel('Remove panel ' + i).click()
  await page.getByLabel('Sheet 1 length').fill('48')
  await page.getByLabel('Sheet 1 width').fill('8')
  await page.getByLabel('Sheet 1 quantity').fill('1')
  await page.getByLabel('Panel 1 length').fill('24')
  await page.getByLabel('Panel 1 width').fill('8')
  await page.getByLabel('Rail grain').selectOption('length')
  await page.getByRole('button', { name: 'Calculate plan' }).click()
  await expect(page.locator('.results > .warning')).toContainText('1 unplaced')
  const calculate = page.getByRole('button', { name: 'Calculate plan' })
  await page.getByLabel('Saw kerf').uncheck()
  await calculate.click()
  await expect(page.getByText('All 2 panels placed')).toBeVisible()
  await page.getByLabel('Rail grain').selectOption('width')
  await calculate.click()
  await expect(page.getByText(/No panels placed/)).toBeVisible()
  await page.getByRole('button', { name: 'Add sheet' }).click()
  await page.getByLabel('Sheet 2 label').fill('Cherry')
  await expect(page.getByLabel('Sheet 1 label')).toHaveValue('Cherry')
  await page.getByLabel('Sheet 2 length').fill('8')
  await page.getByLabel('Sheet 2 width').fill('48')
  await calculate.click()
  await expect(page.getByText('All 2 panels placed')).toBeVisible()
  await expect(page.locator('.sheet-info')).toContainText('Cherry')
})
