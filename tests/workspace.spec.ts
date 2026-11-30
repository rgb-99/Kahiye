import { expect, test } from '@playwright/test';

test('blank intake is previewed then applied and reflected in the packet',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Surviving Member Certificate'})).toBeVisible();
  await page.getByLabel('Transcript').fill('Applicant: Asha Sen, age: 46');
  await page.getByRole('button',{name:'Preview transcript'}).click();
  await expect(page.getByText('applicant: Not recorded → Asha Sen', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Apply changes'}).click();
  await page.getByRole('button',{name:/^Prepare/}).click();
  await expect(page.locator('main pre').first()).toContainText('Applicant: Asha Sen');
});
test('the five-person fixture supports scoped correction and undo',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.getByLabel('Relationship for Pooja Verma').selectOption('sister');
  await expect(page.getByText('Pooja Verma: daughter → sister')).toBeVisible();
  await page.getByRole('button',{name:'Apply changes'}).click();
  await expect(page.getByText(/Pooja Verma — मृतक से संबंध: बहन/)).toBeVisible();
  await page.getByRole('button',{name:/^Prepare/}).click();
  await expect(page.locator('main pre').first()).toContainText('Surviving members (5)');
  await page.getByRole('button',{name:'Undo last change'}).click();
  await expect(page.locator('main pre').first()).toContainText('Pooja Verma · daughter');
});
test('fixture conflict persists and mobile workspace has no horizontal overflow',async({page})=>{
  await page.setViewportSize({width:360,height:900});
  await page.goto('/');
  await page.getByRole('button',{name:/A · Name mismatch/}).click();
  await expect(page.getByText(/Ask next · Mahesh Kumar · name/)).toBeVisible();
  await page.getByRole('button',{name:/^Prepare/}).click();
  await page.getByRole('button',{name:'Next steps'}).click();
  await expect(page.locator('main pre').first()).toContainText('Mahesh Chand');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});

test('missing evidence remains in the complete printable packet',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:/C · Missing documents/}).click();
  await page.getByRole('button',{name:/^Check/}).click();
  await expect(page.locator('.checklist').getByText('Identity proof · Aman Kumar',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:/^Prepare/}).click();
  await page.emulateMedia({media:'print'});
  const packet=page.locator('.print-only');
  await expect(packet).toBeVisible();
  await expect(packet).toContainText('Identity proof · Aman Kumar [missing]');
  await expect(packet).toContainText('Permanent address proof [unknown]');
  await expect(packet).toContainText('verify applicable official format before signing');
});
