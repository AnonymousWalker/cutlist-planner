import { expect, test } from '@playwright/test'

test('prints narrow pieces and offcuts and lists shortages in inches', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
  for (const i of [5, 4, 3, 2]) await page.getByLabel('Remove panel ' + i).click()
  await page.getByLabel('Panel 1 width').fill('1/2"')
  await page.getByLabel('Panel 1 length').fill('34 1/2"')
  const calculate = page.getByRole('button', { name: 'Calculate plan' })
  await calculate.click()
  await expect(page.getByText('All 2 panels placed')).toBeVisible()
  await expect(page.getByText('Panel and offcut dimensions')).toHaveCount(0)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper .pieces')).toContainText('Offcut · ')
  await expect(page.locator('.paper .pieces')).toContainText('Side · 34 1/2″ × 1/2″ · Qty 2')
  await page.emulateMedia({ media: 'screen' })
  await page.getByLabel('Panel 1 length').fill('100"')
  await expect(page.locator('.paper')).toHaveCount(0)
  await calculate.click()
  await expect(page.getByRole('alert')).toContainText('Side · 100″ × 1/2″ · Qty 2')
  await page.getByRole('button', { name: 'Add panel' }).click()
  await page.getByLabel('Panel 2 length').fill('24')
  await page.getByLabel('Panel 2 width').fill('8')
  await calculate.click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper thead')).toContainText('Incomplete · 2 unplaced')
  await expect(page.locator('.paper .warning')).toContainText('Side · 100″ × 1/2″ · Qty 2')
})

test('places measurements along the horizontal and vertical cuts of each panel', async ({
  page,
}) => {
  await page.goto('/')
  const parts = page.locator('.workspace .part')
  await expect(parts).toHaveCount(9)
  for (const part of await parts.all()) {
    const [horizontal, vertical, label] = await part.locator('text').allTextContents()
    await expect(part.locator('title')).toHaveText(`${label} · ${horizontal} × ${vertical}`)
    const bounds = await part.evaluate((group) =>
      Array.from(group.querySelectorAll('rect,text'), (item) =>
        item.getBoundingClientRect().toJSON(),
      ),
    )
    const [panel, top, left, name] = bounds
    expect(top.bottom).toBeLessThan(name.top)
    expect(left.right).toBeLessThan(name.left)
    expect(top.top).toBeGreaterThan(panel.top)
    expect(left.left).toBeGreaterThan(panel.left)
    expect(top.x + top.width / 2).toBeCloseTo(panel.x + panel.width / 2, 0)
    expect(left.y + left.height / 2).toBeCloseTo(panel.y + panel.height / 2, 0)
    const angles = await part.evaluate((group) =>
      Array.from(group.querySelectorAll('text'), (text) => {
        const matrix = text.getScreenCTM()
        return matrix && Math.round((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI)
      }),
    )
    expect(angles.slice(0, 2)).toEqual([0, -90])
  }
})
