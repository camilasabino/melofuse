import type { Page } from '@playwright/test'

export type Destination =
  | 'Create'
  | 'Library'
  | 'Mix'
  | 'Discover'
  | 'Create with AI'
  | 'Stats'

function mainMenuLink(page: Page, name: Exclude<Destination, 'Create'>) {
  return page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('link', { name, exact: true })
}

export async function goTo(page: Page, destination: Destination): Promise<void> {
  if (destination === 'Create') {
    await page.getByRole('link', { name: 'Melofuse home' }).click()
    return
  }

  const link = mainMenuLink(page, destination)
  if (destination === 'Stats' && !(await link.isVisible())) {
    await mainMenuLink(page, 'Library').click()
    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'Stats', exact: true })
      .click()
    return
  }

  await link.click()
}
