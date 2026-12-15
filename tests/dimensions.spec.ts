import { expect, test } from '@playwright/test'

test('reads narrow pieces and offcuts without hovering and lists shortages in inches', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByText('All 9 panels placed')).toBeVisible()
  for (const i of [5, 4, 3, 2]) await page.getByLabel('Remove panel ' + i).click()
  await page.getByLabel('Panel 1 width').fill('1/2"')
  await page.getByLabel('Panel 1 length').fill('34 1/2"')
  const calculate = page.getByRole('button', { name: 'Calculate plan' })
  await calculate.click()
  await expect(page.getByText('All 2 panels placed')).toBeVisible()
  const dimensions = page.getByText('Panel and offcut dimensions')
  await dimensions.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Side · 34 1/2″ × 1/2″ · Qty 2' }),
  ).toBeVisible()
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: /^Offcut · / })
      .first(),
  ).toBeVisible()

  await page.getByLabel('Panel 1 length').fill('100"')
  await calculate.click()
  await expect(page.getByRole('alert')).toContainText('Side · 100″ × 1/2″ · Qty 2')
})
