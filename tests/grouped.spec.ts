import { expect, test } from '@playwright/test'
import { example } from '../src/presentation/example'

test('keeps one full-height offcut and stacks matching rails under both priorities', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
  const project = {
    ...example,
    stock: [{ length: '96', width: '48', quantity: '1' }],
    panels: [
      { label: 'Big', length: '40', width: '24', quantity: '1', grain: 'free' },
      { label: 'Small', length: '23', width: '4', quantity: '2', grain: 'free' },
    ],
  }
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('input[type=file]').setInputFiles({
    name: 'rails.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  })
  for (const priority of ['Least waste', 'Fewest cuts']) {
    await page.getByRole('button', { name: priority }).click()
    await page.getByRole('button', { name: 'Calculate plan' }).click()
    await expect(page.getByText('All 3 panels placed')).toBeVisible()
    await expect(page.locator('.summary strong').last()).toHaveText('5')
    await page.getByText('Panel and offcut dimensions').click()
    await expect(page.getByRole('list')).toContainText('Offcut · 55 7/8″ × 48″ · Qty 1')
    await expect(page.getByRole('list')).toContainText('Small · 23″ × 4″ · Qty 2')
    await page.getByRole('button', { name: 'Cut list' }).click()
    await expect(page.locator('.workspace tbody tr')).toHaveCount(5)
  }
})

for (const priority of ['cuts', 'waste'] as const) {
  test(`combines the best layouts across two sheets for ${priority}`, async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('All 9 panels placed')).toBeVisible()
    const project = {
      ...example,
      priority,
      stock: [{ length: '48', width: '24', quantity: '2' }],
      panels: [
        { label: 'A', length: '16', width: '7', quantity: '4', grain: 'free' },
        { label: 'B', length: '15', width: '14', quantity: '3', grain: 'free' },
        { label: 'C', length: '14', width: '7', quantity: '2', grain: 'free' },
      ],
    }
    page.once('dialog', (dialog) => dialog.accept())
    await page.locator('input[type=file]').setInputFiles({
      name: 'two-sheets.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(project)),
    })
    await expect(page.getByText('Sheet 1 of 2', { exact: true })).toBeVisible()
    await expect(page.getByText('All 9 panels placed')).toBeVisible()
    await expect(page.locator('.summary strong').last()).toHaveText('12')
    await page.getByRole('button', { name: 'Cut list' }).click()
    const cuts = page.locator('.workspace tbody tr')
    await expect(cuts).toHaveCount(8)
    await page.getByLabel('Next sheet').click()
    await expect(cuts).toHaveCount(4)
    await page.getByText('Panel and offcut dimensions').click()
    await expect(page.getByRole('list')).toContainText('Offcut · 31 7/8″ × 24″ · Qty 1')
  })
}
