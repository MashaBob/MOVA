const {test,expect}=require('@playwright/test');
for(const device of ['desktop','mobile']){
test.describe(device,()=>{
test.use(device==='mobile'?{viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1280,height:800}});
test('login form prevents native navigation and emits diagnostics',async({page})=>{
const events=[];await page.route('**/api/guardian-event',async route=>{events.push(route.request().postDataJSON());await route.fulfill({status:204})});
await page.route('**/auth/v1/token?*',route=>route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({code:'invalid_credentials',message:'Invalid login credentials'})}));
await page.goto(process.env.MOVA_TEST_URL||'https://heymova.com');
await page.waitForFunction(()=>typeof document.getElementById('mova-account-button')?.onclick==='function');
await page.frameLocator('#living-portal').locator('#login').click();
const form=page.locator('#mova-account-form');await expect(form).toBeVisible();
await form.locator('[name=email]').fill('guardian-test@example.invalid');await form.locator('[name=password]').fill('invalid-test-only-password');
await form.evaluate(f=>f.requestSubmit());
await expect.poll(()=>events.some(e=>['auth_start','auth_not_ready'].includes(e.event))).toBe(true);
expect(new URL(page.url()).searchParams.has('password')).toBe(false);
expect(JSON.stringify(events)).not.toContain('invalid-test-only-password');
expect(JSON.stringify(events)).not.toContain('guardian-test@example.invalid');
});
});}
