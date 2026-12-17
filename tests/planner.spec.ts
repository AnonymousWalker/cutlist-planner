import { test, expect } from '@playwright/test'
import { example } from '../src/presentation/example'
import type { Project } from '../src/application/project'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
})

test('steps zoom by ten percentage points and cycles grain with one click', async ({ page }) => {
  const zoom = page.getByRole('button', { name: 'Reset zoom' })
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(zoom).toHaveText('110%')
  await zoom.click()
  await page.getByRole('button', { name: 'Zoom out' }).click()
  await expect(zoom).toHaveText('90%')
  const grain = page.getByRole('button', { name: /Side grain/ })
  for (const state of ['Vertical', 'Horizontal', 'Any']) {
    await grain.click()
    await expect(grain).toHaveAccessibleName('Side grain, ' + state)
  }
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
  await expect(page.getByLabel('Panel 1 length')).toHaveAccessibleDescription('2 of 2 unplaced')
  await expect(page.getByLabel('Panel 2 length')).toHaveAccessibleDescription('')
  const warning = page.getByRole('button', { name: 'Panel 1 placement warning' })
  const tooltip = page.getByRole('tooltip')
  await expect(warning).toBeVisible()
  await expect(tooltip).toBeHidden()
  await warning.hover()
  await expect(tooltip).toHaveText('2 of 2 unplaced')
  await page.mouse.move(1, 1)
  await expect(tooltip).toBeHidden()
  await warning.focus()
  await expect(tooltip).toBeVisible()
  await warning.press('Escape')
  await expect(tooltip).toBeHidden()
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
  await expect(page.getByText('Not saved', { exact: true })).toBeVisible()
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

test('keeps a corrupt local draft until the user opens a replacement', async ({ page }) => {
  const key = 'cutlist-planner:project:v1'
  await page.evaluate((key) => localStorage.setItem(key, '{invalid'), key)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Could not restore')
  await expect(page.getByLabel('Project name')).toHaveValue('Base cabinet')
  await expect(page.getByText('Not saved', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open project' })).toBeEnabled()
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe('{invalid')

  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('input[type=file]').setInputFiles({
    name: 'recovered.cutlist.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...example, name: 'Recovered cabinet' })),
  })
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Project name')).toHaveValue('Recovered cabinet')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('reopens an unfinished draft file and retries saving it after storage becomes available', async ({
  page,
}) => {
  await page.evaluate(() => {
    const save = Storage.prototype.setItem
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = save
      throw new DOMException('Storage quota exceeded.', 'QuotaExceededError')
    }
  })
  const file = page.locator('input[type=file]')
  const project: Project = {
    ...example,
    name: 'Unfinished cabinet',
    panels: [{ label: 'Rail', length: '', width: '8', quantity: '2', grain: 'length' }],
  }
  const draft = {
    name: 'unfinished.cutlist.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  }
  page.once('dialog', (dialog) => dialog.accept())
  await file.setInputFiles(draft)
  await expect(page.getByLabel('Project name')).toHaveValue('Unfinished cabinet')
  await expect(page.getByLabel('Panel 1 length')).toHaveValue('')
  await expect(page.getByText('Not saved', { exact: true })).toBeVisible()

  await page.setViewportSize({ width: 390, height: 820 })
  await expect(page.getByText(/Could not save locally/)).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await file.setInputFiles(draft)
  await expect(page.getByText(/Could not save locally/)).toHaveCount(0)
  await page.reload()
  await expect(page.getByLabel('Project name')).toHaveValue('Unfinished cabinet')
  await expect(page.getByLabel('Panel 1 length')).toHaveValue('')
})

test('waits for the selected file before starting another calculation', async ({ page }) => {
  await page.evaluate(() => {
    const release = new Promise<void>((resolve) => {
      window.addEventListener('resume-project-read', () => resolve(), { once: true })
    })
    const text = Blob.prototype.text
    Blob.prototype.text = async function () {
      await release
      return text.call(this)
    }
  })
  const project: Project = {
    ...example,
    name: 'Single rail',
    panels: [{ label: 'Rail', length: '24', width: '8', quantity: '1', grain: 'length' }],
  }
  await page.locator('input[type=file]').setInputFiles({
    name: 'rail.cutlist.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  })
  await expect(page.getByRole('button', { name: 'Calculate plan' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Open project' })).toBeDisabled()
  page.once('dialog', (dialog) => dialog.accept())
  await page.evaluate(() => window.dispatchEvent(new Event('resume-project-read')))
  await expect(page.getByText('1 panel placed', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print plan' })).toBeEnabled()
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
  await expect(page.locator('.workspace tbody tr')).toHaveCount(13)
  await expect(page.locator('.workspace table')).toHaveCount(2)
  await page.getByRole('button', { name: 'Layout', exact: true }).click()
  const diagrams = page.locator('.workspace .diagram')
  await expect(diagrams).toHaveCount(2)
  await expect(page.getByLabel('Next sheet')).toHaveCount(0)
  await diagrams.last().scrollIntoViewIfNeeded()
  await expect(diagrams.last()).toBeInViewport()
  await expect(diagrams.first()).not.toBeInViewport()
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
  await expect(page.getByLabel('Panel 1 quantity')).toHaveAccessibleDescription('1 of 2 unplaced')
  await page.getByLabel('Saw kerf').uncheck()
  await expect(page.locator('.editor .shortage')).toHaveCount(0)
  await calculate.click()
  await expect(page.getByText('All 2 panels placed')).toBeVisible()
  await page.getByRole('button', { name: 'Rail grain, Horizontal' }).click()
  await page.getByRole('button', { name: 'Rail grain, Any' }).click()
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

test('panels highlight on hover and dragging moves the drawing until fit', async ({ page }) => {
  const part = page.locator('.workspace .part').first()
  await part.hover()
  const other = page.locator('.workspace .part[opacity="0.55"]').first()
  await expect(other).toBeVisible()
  await part.click()
  await expect(other).toBeVisible()
  await page.mouse.move(1, 1)
  await expect(other).toHaveCount(0)
  const diagram = page.locator('.workspace .diagram')
  const before = await diagram.boundingBox()
  if (!before) throw new Error('Missing diagram')
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
  await page.mouse.down()
  await page.mouse.move(before.x + before.width / 2 + 48, before.y + before.height / 2 + 25, {
    steps: 5,
  })
  await page.mouse.up()
  await expect
    .poll(() => diagram.boundingBox())
    .toMatchObject({ x: before.x + 48, y: before.y + 25 })
  await page.getByLabel('Fit to view').click()
  await expect.poll(() => diagram.boundingBox()).toEqual(before)
})

test('keeps Calculate plan near the desktop edge while the tables scroll', async ({ page }) => {
  const calculate = page.getByRole('button', { name: 'Calculate plan' })
  const bottomGap = () =>
    calculate.evaluate((button) => innerHeight - button.getBoundingClientRect().bottom)
  await page.setViewportSize({ width: 1920, height: 1080 })
  for (const i of [5, 4, 3]) await page.getByLabel('Remove panel ' + i).click()
  await expect(calculate).toBeInViewport({ ratio: 1 })
  expect(await bottomGap()).toBeLessThanOrEqual(32)
  for (const name of ['Panels', 'Stock sheets']) {
    const inset = await page.getByRole('heading', { name, exact: true }).evaluate((heading) => {
      const section = heading.closest('section')!
      return heading.getBoundingClientRect().top - section.getBoundingClientRect().top
    })
    expect(inset).toBeLessThanOrEqual(36)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  for (let i = 0; i < 10; i++) await page.getByRole('button', { name: 'Add panel' }).click()
  const gap = await bottomGap()
  await page.getByLabel('Sheet 1 width').scrollIntoViewIfNeeded()
  await expect(page.getByLabel('Panel 1 width')).not.toBeInViewport()
  await expect(calculate).toBeInViewport({ ratio: 1 })
  expect(await bottomGap()).toEqual(gap)
})
