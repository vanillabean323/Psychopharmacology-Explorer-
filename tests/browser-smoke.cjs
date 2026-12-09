// Optional local end-to-end check: Node + Playwright + Chromium.
const {chromium} = require('playwright');
const {createServer} = require('node:http');
const {existsSync} = require('node:fs');
const {readFile} = require('node:fs/promises');
const {resolve, join, extname} = require('node:path');
const assert = require('node:assert/strict');
const root = resolve(__dirname, '..');
const prefix = '/Psychopharmacology-Explorer-/';
const types = {'.html':'text/html', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json'};
const server = createServer(async (req,res) => {
  const path = new URL(req.url,'http://localhost').pathname;
  const suffix = path.startsWith(prefix) && path.slice(prefix.length);
  if (suffix === false || suffix.includes('..')) return res.writeHead(404).end();
  try {
    const file = suffix || 'index.html';
    const bytes = await readFile(join(root,file));
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'}).end(bytes);
  } catch { res.writeHead(404).end(); }
});
const claim = {sourceUrl:'https://example.org/evidence', evidenceType:'Synthetic fixture',verifiedOn:'2026-12-07'};
const sample = (id, effects, reviewStatus='reviewed') => ({
  id, name:'Fixture ' + id.toUpperCase(),brands:['Example ' + id],className:'Fixture class',reviewStatus,
  indications:[{...claim,label:'Fixture indication',status:'FDA-approved'}],effects,
});
const data = {medications:[
  {...sample('a', [{...claim,label:'Weight gain',level:'Higher'}]),
    pharmacology:[{...claim,label:'Fixture action',category:'Receptor',target:'Fixture target'}]},
  {...sample('b',[]),indications:[{...claim,label:'Fixture qualifier',group:'Other indication',status:'off-label'}]},sample('c',[]),sample('d',[]),
  sample('pending',[],'draft'),
]};
(async () => {
  await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).on('error',reject));
  let browser;
  try {
    browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),args:['--no-sandbox']});
    const page = await browser.newPage({viewport:{width:320,height:720}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url='http://127.0.0.1:' + server.address().port + prefix;
    await page.goto(url);
    await page.getByText('No owner-reviewed medications are available yet.',{exact:false}).waitFor();
    assert.equal(await page.locator('#results article').count(),0);
    await page.route('**/data/medications.json',route=>route.fulfill({json:data}));
    await page.goto(url);
    await page.locator('#results article').first().waitFor();
    assert.equal(await page.locator('#results article').count(),4);
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(horizontalOverflow,false);
    await page.getByLabel('Medication name or class').fill('EXAMPLE B');
    assert.equal(await page.locator('#results article').count(),1);
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByLabel('Indication status').selectOption('off-label');
    assert.equal(await page.locator('#results article').count(),1);
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByText('More filters').click();
    await page.getByLabel('Pharmacology target').selectOption('Fixture target');
    assert.equal(await page.locator('#results article').count(),1);
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByLabel('Adverse effect',{exact:true}).selectOption('Weight gain');
    await page.getByLabel('Qualitative category').selectOption('Higher');
    assert.equal(await page.locator('#results article').count(),1);
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByRole('button',{name:'Add Fixture A to comparison'}).click();
    await page.getByRole('button',{name:'Add Fixture B to comparison'}).click();
    await page.getByRole('link',{name:'View comparison'}).click();
    assert.equal(await page.locator('#compare-content thead th').count(),3);
    const weight = page.getByRole('rowheader',{name:'Weight gain'}).locator('..');
    await weight.getByText('Unknown in this catalog').waitFor();
    await weight.getByText('Weight gain · Higher').click();
    await weight.getByRole('link',{name:'Source for Weight gain'}).waitFor();
    await page.getByLabel('Comparison indication').selectOption('Other indication');
    await page.getByRole('rowheader',{name:'Other indication'}).waitFor();
    assert.equal(await page.getByRole('rowheader',{name:'Fixture indication'}).count(),0);
    await page.getByRole('button',{name:'Add Fixture C to comparison'}).click();
    assert.equal(await page.locator('#compare-content thead th').count(),4);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
    assert.equal(await page.getByRole('button',{name:'Add Fixture D to comparison'}).isDisabled(),true);
    await page.getByRole('button',{name:'Clear comparison'}).click();
    assert.equal(await page.locator('#compare-content table').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS: nested deployment path, 320px layout, review gate, search, filters, reset, comparison and unknown.');
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(err=>{ console.error(err); process.exitCode=1; });
