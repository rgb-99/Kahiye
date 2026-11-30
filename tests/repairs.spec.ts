import {test,expect} from '@playwright/test';

test('reported Hindi phrasing gives context guidance when empty and corrects a loaded case',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:/^Read back/}).click();
  await page.locator('#transcript').fill('पूजा महेश की बहन है, बेटी नहीं।');
  await page.getByRole('button',{name:'Preview transcript'}).click();
  await expect(page.getByText(/Load a case first/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Apply changes',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:'Discard case',exact:true}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.locator('#transcript').fill('पूजा महेश की बहन है, बेटी नहीं।');
  await page.getByRole('button',{name:'Preview transcript'}).click();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  await expect(page.getByLabel('Relationship for Pooja Verma')).toHaveValue('sister');
  await expect(page.locator('.summary')).toContainText('5 recorded');
});

test('reported Wispr sentence works without a comma before not',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.getByRole('button',{name:'Wispr Flow / External dictation'}).click();
  await page.locator('#transcript').fill("Pooja is Mahesh's sister not daughter.");
  await page.getByRole('button',{name:'Preview transcript'}).click();
  await expect(page.getByText('Pooja Verma: daughter → sister')).toBeVisible();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  await expect(page.getByLabel('Relationship for Pooja Verma')).toHaveValue('sister');
  await expect(page.locator('.summary')).toContainText('5 recorded');
});

test('Wispr-compatible insertion focuses the transcript and requires confirmation',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Wispr Flow / External dictation'}).click();
  await expect(page.locator('#transcript')).toBeFocused();
  // Simulates text insertion only, not physical Wispr audio recognition.
  await page.locator('#transcript').fill('Applicant: New Synthetic Person, age: 48');
  await expect(page.locator('.summary')).not.toContainText('New Synthetic Person');
  await page.getByRole('button',{name:'Preview transcript'}).click();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  await expect(page.locator('.summary')).toContainText('New Synthetic Person');
  await page.getByText('Applied sections and original input').click();
  await expect(page.getByText('Applicant · external dictation')).toBeVisible();
});

test('all documented fixtures load and the predeceased person stays outside the roster',async({page})=>{
  await page.goto('/');
  await page.getByText('Domain scenarios — full documented cases').click();
  await page.getByRole('button',{name:/Savitri: siblings/}).click();
  await expect(page.locator('.summary')).toContainText('5 recorded');
  await page.getByRole('button',{name:/^Prepare/}).click();
  await expect(page.locator('main pre').first()).toContainText('Context only (not a survivor): Ravi Sharma');
  await page.getByRole('button',{name:'Next steps',exact:true}).click();
  await expect(page.locator('main pre').first()).toContainText('C-18');
  await expect(page.locator('main pre').first()).toContainText('C-81');
});

test('representative form records a specific desk review without clearing unrelated missing ID',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:/C · Missing documents/}).click();
  await page.getByRole('button',{name:/^Check/}).click();
  await page.getByLabel('Member',{exact:true}).selectOption({label:'Aman Kumar'});
  await page.getByLabel('Representative name',{exact:true}).fill('Synthetic Adult');
  await page.getByLabel('Relationship to member').fill('Reported relative');
  await page.getByLabel('Authority and signature evidence / desk advice').fill('Synthetic desk authority review');
  await page.getByLabel('Authority/signature requirements verified at desk').check();
  await page.getByRole('button',{name:'Preview representative',exact:true}).click();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  const minor=page.locator('.checklist article').filter({hasText:'Minor representative · Aman Kumar'});
  await expect(minor.locator('.status')).toHaveText('reviewed');
  const id=page.locator('.checklist article').filter({hasText:'Identity proof · Aman Kumar'});
  await expect(id.locator('.status')).toHaveText('missing');
});

test('unsupported compound content cannot partially commit from the UI',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.locator('#transcript').fill("Pooja is Mahesh's sister\nRemove the forgotten person");
  await page.getByRole('button',{name:'Preview transcript'}).click();
  await expect(page.getByRole('button',{name:'Apply changes',exact:true})).toHaveCount(0);
  await expect(page.getByLabel('Relationship for Pooja Verma')).toHaveValue('daughter');
});

test('operator read-aloud plays audio without acknowledgement and cancels stale callbacks',async({page})=>{
  await page.addInitScript(()=>{
    const w=window as any;
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'hi-IN'}],addEventListener(){},removeEventListener(){},cancel(){},pause(){},resume(){},speak(u:any){w.lastUtterance=u;u.onstart?.();}}});
    w.SpeechSynthesisUtterance=class{constructor(public text:string){}};
  });
  await page.goto('/');await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.getByRole('button',{name:'Read aloud by operator',exact:true}).first().click();
  const first=page.locator('.readback article').first();
  await expect(first.getByText('Acknowledged',{exact:true})).toHaveCount(0);
  await expect(first.locator('p span').nth(0)).toHaveAttribute('style',/background/);
  await page.evaluate(()=>{const w=window as any;w.oldUtterance=w.lastUtterance;w.lastUtterance.onend();});
  await expect(first.locator('p span').nth(1)).toHaveAttribute('style',/background/);
  await first.getByRole('button',{name:'Spot an error / Dictate fix'}).click();
  await page.evaluate(()=>(window as any).oldUtterance.onend());
  await expect(page.locator('.readback article.speaking')).toHaveCount(0);
  await expect(page.locator('#transcript')).toBeFocused();
});
