import { test, expect } from '@playwright/test'
import { example } from '../src/presentation/example'
import type { Project } from '../src/application/project'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
})

test('edits offline, protects stale results and reopens the local draft', async ({
  page,
  context,
}) => {
  await context.setOffline(true)
  await page.getByLabel('Panel 1 length').fill('100')
  await expect(page.getByRole('button', { name: 'Print plan' })).toBeDisabled()
  await page.getByRole('button', { name: 'Calculate plan' }).click()
  await expect(page.getByText('Incomplete · 2 unplaced').first()).toBeVisible()
  await page.getByRole('button', { name: 'Cut list' }).click()
  await expect(page.locator('.workspace tbody tr').first()).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper .warning').first()).toContainText('Side')
  await context.setOffline(false)
  await page.emulateMedia({ media: 'screen' })
  await page.reload()
  await expect(page.getByLabel('Panel 1 length')).toHaveValue('100')
  await expect(page.locator('.results > .warning')).toContainText('2 unplaced')
})

test('round trips an editable file and refuses a malformed project', async ({ page }) => {
  const download = page.waitForEvent('download')
  await page.getByLabel('Save project as file').click()
  const saved = await download
  await page.getByLabel('Project name').fill('Renamed')
  const file = page.locator('input[type=file]')
  await file.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('alert')).toContainText('Could not open')
  await expect(page.getByLabel('Project name')).toHaveValue('Renamed')
  page.once('dialog', (dialog) => dialog.accept())
  await file.setInputFiles(await saved.path())
  await expect(page.getByLabel('Project name')).toHaveValue('Base cabinet')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
})

test('real solver switches between fewer cuts and less waste on identical stock', async ({
  page,
}) => {
  const project: Project = {
    ...example,
    material: 'Oak',
    stock: [{ length: '48', width: '24', quantity: '3' }],
    panels: [
      { label: 'A', length: '9', width: '16', quantity: '3', grain: 'free' },
      { label: 'B', length: '24', width: '7', quantity: '1', grain: 'free' },
      { label: 'C', length: '21', width: '4', quantity: '3', grain: 'free' },
    ],
  }
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('input[type=file]').setInputFiles({
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  })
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
  const file = page.locator('input[type=file]')
  const project: Project = {
    ...example,
    material: 'Maple',
    stock: [{ length: '48', width: '8', quantity: '1' }],
    panels: [{ label: 'Rail', length: '24', width: '8', quantity: '2', grain: 'length' }],
  }
  page.once('dialog', (dialog) => dialog.accept())
  await file.setInputFiles({
    name: 'kerf.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  })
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
