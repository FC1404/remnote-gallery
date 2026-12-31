import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';

const port = 18719,
  url = 'http://localhost:' + port;
const server = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, GALERIE_PORT: String(port) },
  windowsHide: true,
});
const browser = await chromium.launch({ args: ['--disable-gpu'] });
const errors = [];
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1140, height: 510 } });
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const screenshot = async (name) => {
    if (shots) await page.screenshot({ path: shots + '/' + name + '.png', fullPage: true });
  };
  const button = (root, name) => root.getByRole('button', { name, exact: true });
  const mainLabels = ['Umbenennen', 'Titelbild ändern', 'Bilddarstellung', 'Vorschaugröße', 'Dokument löschen'];
  async function galleryMode(root,label,checked) {
    await settings(root).click();
    await button(root,'Bilddarstellung').click();
    assert.deepEqual(await root.locator('.settings-menu button').allTextContents(),displayLabels);
    if (checked !== undefined) assert.deepEqual(
      await root.locator('.settings-menu button[aria-pressed=true]').allTextContents(),checked ? [checked] : []);
    await button(root,label).click();
    await root.locator('.settings-menu').waitFor({state:'detached'});
  }
  async function askDocumentDelete(root,title,menuRoot=root) {
    await button(root,'Optionen für '+title).click();
    await button(menuRoot,'Dokument löschen').waitFor();
    assert.equal(await menuRoot.locator('.menu:visible hr + button.delete-document:last-child').count(),1);
    await button(menuRoot,'Dokument löschen').click();
    const confirmation = root.getByRole('alertdialog',{name:'Dokument löschen?'});
    await confirmation.waitFor();
    assert.ok((await confirmation.innerText()).includes(title));
    assert.ok(await button(confirmation,'Abbrechen').evaluate(btn=>btn===document.activeElement));
  }
  const displayLabels = ['Bild einpassen', 'Bild ausfüllen', 'Bild dehnen'];
  async function displayOptions(root, checked) {
    const buttons = root.locator('.menu:visible button');
    await buttons.first().waitFor();
    assert.deepEqual(await buttons.allTextContents(),mainLabels);
    await button(root,'Bilddarstellung').click();
    assert.deepEqual(await buttons.allTextContents(),displayLabels);
    assert.equal(await root.locator('.menu:visible button[aria-pressed=true]').innerText(),checked);
  }
  const topAdd = root => button(root, 'Neues Dokument hinzufügen');
  const settings = root => button(root, 'Galerieeinstellungen');
  async function toggle(root, label) {
    await settings(root).click();
    await button(root.locator('.settings-menu'), label).click();
    await root.locator('.settings-menu').waitFor({state:'detached'});
  }
  const checkHeader = async (root) => {
    const heading = await root.locator('.gallery-header h2').boundingBox();
    const plus = await topAdd(root).boundingBox();
    const sliders = await settings(root).boundingBox();
    const grid = await root.locator('.grid').boundingBox();
    assert.equal(await root.locator('.gallery-header h2').evaluate(el => getComputedStyle(el).fontSize),'16px');
    assert.deepEqual([plus.width,plus.height,sliders.width,sliders.height],[28,28,28,28]);
    assert.ok(Math.abs(heading.x - grid.x) < 1);
    assert.ok(Math.abs(plus.x + plus.width - grid.x - grid.width) < 1);
    assert.ok(heading.x + heading.width < plus.x && plus.y + plus.height < grid.y);
    assert.ok(heading.x + heading.width < sliders.x && sliders.x + sliders.width < plus.x);
  };
  const file = {
    name: 'Foto.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  };
  await page.goto(pathToFileURL('Vorschau.html').href);
  await checkHeader(page);
  const titleTools = page.locator('.gallery-heading');
  const visibleTitleTools = () => titleTools.locator('.gallery-status').evaluateAll(buttons => buttons.map(btn => getComputedStyle(btn).opacity !== '0'));
  await page.mouse.move(2, 2);
  assert.deepEqual(await visibleTitleTools(), [false, false]);
  const editTitle = button(titleTools, 'Galerie umbenennen');
  assert.equal(await editTitle.evaluate(btn => getComputedStyle(btn).opacity), '0');
  await titleTools.locator('h2').hover();
  assert.deepEqual(await visibleTitleTools(), [true, true]);
  const hoverStyle = btn => btn.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
  await button(titleTools, 'Galerie ausblenden').hover();
  const toolHoverStyle = await hoverStyle(button(titleTools, 'Galerie ausblenden'));
  await editTitle.hover();
  assert.deepEqual(await hoverStyle(editTitle), toolHoverStyle);
  await editTitle.click();
  await page.getByLabel('Galerietitel').waitFor();
  await page.getByLabel('Galerietitel').press('Escape');
  await titleTools.locator('h2').hover();
  await button(titleTools, 'Galerie sperren').click();
  await page.mouse.move(2, 2);
  assert.deepEqual(await visibleTitleTools(), [true, false]);
  const lockStatus = button(titleTools, 'Galerie entsperren');
  const titleBounds = await titleTools.locator('h2').boundingBox();
  assert.ok(Math.abs((await lockStatus.boundingBox()).x - titleBounds.x - titleBounds.width - 2) <= 1);
  await titleTools.locator('h2').hover();
  assert.ok(Math.abs((await lockStatus.boundingBox()).x - titleBounds.x - titleBounds.width - 2) <= 1);

  await button(titleTools, 'Galerie ausblenden').click();
  await page.mouse.move(2, 2);
  assert.deepEqual(await visibleTitleTools(), [true, true]);
  await button(titleTools, 'Galerie entsperren').click();
  await page.mouse.move(2, 2);
  assert.deepEqual(await visibleTitleTools(), [true, false]);
  await button(titleTools, 'Galerie einblenden').click();
  await page.mouse.move(2, 2);
  assert.deepEqual(await visibleTitleTools(), [false, false]);
  assert.equal(await page.locator('.tile.add').count(), 1);
  assert.equal(await page.locator('article').count(), 2);
  console.log('Direkte Titelschalter: Hover, Sperre, Sichtbarkeit, unabhängige Zustände und dauerhaft sichtbare aktive Symbole OK');
  await screenshot('Vorschau');
  if (shots) {
    await page.locator('.more').nth(1).click();
    await page.mouse.move(1,1);
    await screenshot('Drei-Punkte');
    await displayOptions(page,'Bild ausfüllen');
    await page.mouse.move(1,1);
    await page.locator('.gallery').screenshot({path:shots+'/Bilddarstellung.png'});
    await page.keyboard.press('Escape');
    await page.mouse.click(1,1);
    await askDocumentDelete(page,'Architektur der Moderne');
    await page.mouse.move(1,1);
    await page.locator('.gallery').screenshot({path:shots+'/Dokument-Loeschen.png'});
    await button(page,'Abbrechen').click();
    await settings(page).click();
    await button(page,'Bilddarstellung').click();
    await page.mouse.move(1,1);
    await page.locator('.gallery').screenshot({path:shots+'/Alle-Bilder.png'});
    await page.keyboard.press('Escape');
    await page.mouse.click(1,1);
  }
  const positions = root => root.locator('.gallery, .gallery-header, .grid, .tile, .demo-info')
    .evaluateAll(nodes => nodes.map(node => {
      const {x,y,width,height} = node.getBoundingClientRect();
      return [x,y,width,height];
    }));
  const hoverOff = 'Bildvorschau bei Hover deaktivieren';
  const hoverOn = 'Bildvorschau bei Hover aktivieren';
  const preview = page.locator('.hover-local .hover-image');
  const firstTile = page.locator('.open').first();
  const hoverLayout = await positions(page);
  await firstTile.hover();
  await page.waitForTimeout(260);
  assert.equal(await preview.count(),0);
  await preview.waitFor({timeout:3000});
  await page.waitForTimeout(180);
  const firstPreview = await preview.boundingBox();
  const tileBox = await firstTile.boundingBox();
  assert.ok(firstPreview.width > tileBox.width && firstPreview.width <= 600 && firstPreview.height <= 400);
  assert.ok(firstPreview.x > tileBox.x + tileBox.width);
  assert.deepEqual(await positions(page),hoverLayout);
  assert.equal(await preview.locator('img').getAttribute('src'),await firstTile.locator('img').getAttribute('src'));
  await screenshot('Hover');
  await page.locator('.more').first().hover();
  await preview.waitFor({state:'detached'});
  await page.waitForTimeout(600);
  assert.equal(await preview.count(),0);
  await firstTile.hover();
  await page.locator('.caption').nth(1).hover();
  await preview.waitFor();
  assert.equal(await preview.locator('img').getAttribute('src'),await page.locator('.photo img').nth(1).getAttribute('src'));
  await page.keyboard.press('Escape');
  await preview.waitFor({state:'detached'});
  await toggle(page,hoverOff);
  await page.reload();
  await firstTile.hover();
  await page.waitForTimeout(600);
  assert.equal(await preview.count(),0);
  await toggle(page,hoverOn);
  await page.mouse.move(1,1);
  console.log('Hover in der Vorschau: Verzögerung, Menü, Wechsel, Esc und Einstellung OK');
  async function sizeEditor(root, expected) {
    await button(root,'Vorschaugröße').click();
    const form = root.locator('.preview-size');
    const width = form.getByLabel('Breite in Pixeln');
    const height = form.getByLabel('Höhe in Pixeln');
    await form.waitFor();
    assert.deepEqual([Number(await width.inputValue()),Number(await height.inputValue())],expected);
    assert.ok(await form.evaluate(el=>el.scrollWidth <= el.clientWidth));
    return {
      form, width, height,
      async save(w,h) {
        await width.fill(String(w));
        await height.fill(String(h));
        await button(form,'Speichern').click();
        await form.waitFor({state:'detached'});
      }
    };
  }
  const openSize = async (card, expected) => {
    await (card ? page.locator('.more').first() : settings(page)).click();
    return sizeEditor(page,expected);
  };
  let editor = await openSize(false,[600,400]);
  await screenshot('Groesse-Galerie');
  for(const bad of ['0','-1','2.3','']) {
    await editor.width.fill(bad);
    assert.equal(await button(editor.form,'Speichern').isDisabled(),true);
  }
  await button(editor.form,'Abbrechen').click();
  await button(page,'Vorschaugröße').waitFor();
  await page.keyboard.press('Escape');
  await (await openSize(false,[600,400])).save(720,460);
  await firstTile.hover();
  await preview.waitFor();
  assert.equal((await preview.boundingBox()).width,720);
  await (await openSize(false,[720,460])).save(480,350);
  await page.reload();
  await firstTile.hover();
  await preview.waitFor();
  assert.equal((await preview.boundingBox()).width,480);
  await (await openSize(true,[480,350])).save(640,180);
  await (await openSize(false,[480,350])).save(350,300);
  await page.reload();
  await firstTile.hover();
  await preview.waitFor();
  assert.equal((await preview.boundingBox()).height,180);
  await page.locator('.open').nth(1).hover();
  await page.waitForFunction(()=>document.querySelector('.hover-image')?.clientWidth === 350);
  editor = await openSize(true,[640,180]);
  await screenshot('Groesse-Kachel');
  await button(editor.form,'Galeriegröße übernehmen').click();
  await firstTile.hover();
  await page.waitForFunction(()=>document.querySelector('.hover-image')?.clientWidth === 350);
  editor = await openSize(false,[350,300]);
  await button(editor.form,'Standard · 600 × 400').click();
  await page.mouse.move(1,1);
  assert.deepEqual(await positions(page),hoverLayout);
  console.log('Vorschaugrößen: Standard, Eingabeprüfung, Abbruch, Übernahme, Ausnahmen und Neuladen OK');
  // Match the gallery width in the reference at 125% zoom.
  const compact = await browser.newPage({viewport:{width:1126,height:680},deviceScaleFactor:1.25});
  await compact.goto(pathToFileURL('Vorschau.html').href);
  await compact.locator('.grid').waitFor();
  await compact.evaluate(() => {
    const examples = [...document.querySelectorAll('.photo img')].map(img => img.src);
    const cards = Array.from({length:9}, (_,i) => ({
      id:'sample'+i, title:'Beispiel '+(i+1), cover: i===8 ? {} : {src:examples[i%2],origin:'legacy'}
    }));
    localStorage.setItem('remnote-gallery-demo-v1',JSON.stringify({
      name:'Galerie', cards, notes:{}, view:{locked:true,showTitles:false,showRow:true}
    }));
  });
  await compact.reload();
  await compact.addStyleTag({content:'main {padding: 0 !important}'});
  await compact.locator('.demo-row').waitFor();
  await checkHeader(compact);
  const layout = await compact.locator('article').evaluateAll(nodes => nodes.map(node => {
    const {x,y,width,height}=node.getBoundingClientRect();return {x,y,width,height};
  }));
  assert.equal(layout.filter(t=>t.y===layout[0].y).length,5);
  assert.equal(new Set(layout.map(t=>t.y)).size,2);
  assert.ok(layout.every(t=>t.width===208 && t.height===118));
  assert.equal(layout[0].x,layout[5].x);
  console.log('Kompaktansicht bei 125 %: 5 Spalten, 2 Reihen, 9 Kacheln OK');
  const beforeMenu = await positions(compact);
  await compact.locator('.open').nth(4).hover();
  const leftPreview = compact.locator('.hover-local .hover-image');
  await leftPreview.waitFor();
  const leftBox = await leftPreview.boundingBox();
  assert.ok(leftBox.x + leftBox.width < (await compact.locator('.open').nth(4).boundingBox()).x);
  await compact.locator('.open').last().hover();
  await compact.waitForTimeout(600);
  assert.equal(await leftPreview.count(),0);
  assert.deepEqual(await positions(compact),beforeMenu);
  const galleryBounds = await compact.locator('.gallery').boundingBox();
  const popup = compact.locator('.options .menu');
  for (const index of [1,6]) {
    const trigger = compact.locator('.more').nth(index);
    await trigger.hover();
    await trigger.click();
    await popup.waitFor();
    assert.deepEqual(await popup.locator('button').allTextContents(),mainLabels);
    const menuBounds = await popup.boundingBox();
    const dotBounds = await trigger.boundingBox();
    assert.ok(menuBounds.y >= galleryBounds.y);
    assert.ok(menuBounds.y > dotBounds.y + dotBounds.height, 'Das Menü muss unter dem Button öffnen');
    assert.ok(await popup.evaluate(menu => menu.scrollHeight === menu.clientHeight));
    assert.deepEqual(await positions(compact),beforeMenu);
    if (shots) await compact.screenshot({
      path: shots + (index === 1 ? '/Kachelmenue.png' : '/Letzte-Reihe.png'),
      clip: {x:0, y:0, width:1126, height:Math.ceil(Math.max(menuBounds.y+menuBounds.height+14,galleryBounds.y+galleryBounds.height))}
    });
    // Exercise content that grows after opening, beyond the full iframe height.
    await popup.evaluate(menu => {
      for (let n=0; n<35; n++) {
        const action = document.createElement('button');
        action.textContent = 'Weitere Option ' + (n+1);
        menu.appendChild(action);
      }
    });
    await popup.locator('button').last().scrollIntoViewIfNeeded();
    assert.ok((await popup.boundingBox()).y > dotBounds.y + dotBounds.height);
    assert.ok(await popup.evaluate(menu => {
      const last = menu.lastElementChild.getBoundingClientRect();
      const panel = menu.getBoundingClientRect();
      return menu.scrollTop > 0 && last.top >= panel.top && last.bottom <= panel.bottom;
    }));
    assert.deepEqual(await positions(compact),beforeMenu);
    await compact.keyboard.press('Escape');
    await popup.waitFor({state:'detached'});
    assert.deepEqual(await positions(compact),beforeMenu);
  }
  console.log('Kachelmenü mit 5 Einträgen und Stresstest mit 40: keine Verschiebung');
  // Change only the document width, as RemNote does when toggling its sidebar.
  await compact.setViewportSize({width:1550,height:780});
  await compact.addStyleTag({content:'main {max-width:none !important}'});
  await toggle(compact,'Galerie entsperren');
  for (const [label,w,h] of [['Klein',160,128],['Mittel',208,154],['Groß',320,218]]) {
    await settings(compact).click();
    await button(compact,'Kachelgröße').click();
    await button(compact,label).click();
    for (const titles of [false,true]) {
      if (titles) await toggle(compact,'Dokumententitel einblenden');
      for (const available of [1372,1072,1372,w*2+12,w*2+11,w-20,1372]) {
        await compact.locator('.gallery').evaluate((el,n)=>el.style.width=(n+6)+'px',available);
        const grid=compact.locator('.grid');
        if (available<w) await compact.locator('[data-scroll-tiles]').waitFor();
        const sizes=await grid.evaluate(el=>{
          const tiles=Array.from(el.querySelectorAll('.tile'));
          const boxes=selector=>Array.from(el.querySelectorAll(selector),node=>{
            const r=node.getBoundingClientRect();
            return [r.width,r.height];
          });
          return {tiles:boxes('.tile'),photos:boxes('.photo'),
            columns:tiles.filter(t=>t.offsetTop===tiles[0].offsetTop).length,
            overflow:getComputedStyle(el).overflowX,scrollWidth:el.scrollWidth};
        });
        assert.deepEqual(sizes.tiles,Array(10).fill([w,h-(titles?0:36)]));
        assert.deepEqual(sizes.photos,Array(9).fill([w-2,h-38]));
        assert.equal(sizes.columns,Math.max(1,Math.floor((available+12)/(w+12))));
        if(available<w) {
          assert.equal(sizes.overflow,'auto');
          assert.equal(sizes.scrollWidth,w);
        }
      }
    }
    await toggle(compact,'Dokumententitel ausblenden');
    console.log(label,w,h,'Seitenleiste, Spaltenumbruch, sehr schmale Ansicht, mit und ohne Titel OK');
  }
  await compact.close();
  const askDelete = async (root) => {
    await settings(root).click();
    await button(root,'Galerie löschen').waitFor();
    const option = await button(root,'Galerie löschen').boundingBox();
    await button(root,'Galerie löschen').click();
    await root.getByRole('alertdialog').waitFor();
    const confirmation = await button(root,'Löschen').boundingBox();
    assert.ok(confirmation.y + confirmation.height <= option.y || confirmation.y >= option.y + option.height,
      'Bestätigung überlappt den vorherigen Löschmenüeintrag');
    const description = await root.locator('#delete-description p').last().boundingBox();
    assert.ok(confirmation.y - description.y - description.height <= 52, 'Löschdialog enthält unnötigen Abstand');
    assert.ok(await button(root,'Abbrechen').evaluate(el => el === document.activeElement));
  };
  await toggle(page, 'Galerie sperren');
  assert.equal(await page.locator('.tile.add').count(), 0);
  assert.equal(await button(page,'Galerie').isDisabled(),true);
  await page.reload();
  await page.locator('.gallery-header h2').waitFor();
  assert.equal(await button(page,'Galerie').isDisabled(),true);
  assert.equal(await page.locator('.tile.add').count(),0);
  await screenshot('Gesperrt');
  await toggle(page, 'Galerie ausblenden');
  await page.reload();
  const header = page.locator('.gallery-header');
  await button(header,'Galerie einblenden').waitFor();
  assert.equal(await page.locator('.grid, .tile').count(),0);
  assert.equal(await header.locator('.gallery-status[data-active]').count(),2);
  await screenshot('Ausgeblendet-und-gesperrt');
  await button(header,'Galerie entsperren').click();
  assert.equal(await button(header,'Galerie entsperren').count(),0);
  assert.ok(await button(header,'Galerie').isEnabled());
  assert.equal(await page.locator('.tile').count(),0);
  await topAdd(page).click();
  await page.getByLabel('Dokumenttitel').waitFor();
  assert.equal(await page.locator('article').count(),0);
  await button(page,'Abbrechen').click();
  await toggle(page,'Galerie einblenden');
  assert.equal(await header.locator('.gallery-status[data-active]').count(),0);
  assert.equal(await page.locator('article').count(),2);
  assert.equal(await page.locator('.tile.add').count(),1);
  await toggle(page,'Galerie ausblenden');
  await toggle(page,'Galerie sperren');
  await button(header,'Galerie einblenden').press('Enter');
  assert.equal(await button(header,'Galerie einblenden').count(),0);
  assert.ok(await button(header,'Galerie entsperren').isVisible());
  assert.equal(await page.locator('article').count(),2);
  assert.equal(await page.locator('.tile.add').count(),0);
  await topAdd(page).click();
  await page.getByLabel('Dokumenttitel').waitFor();
  await button(page,'Abbrechen').click();
  await askDelete(page);
  await screenshot('Loeschen');
  await button(page,'Abbrechen').click();
  assert.equal(await page.locator('article').count(),2);
  await askDelete(page);
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('alertdialog').count(),0);
  await toggle(page,'Galerie entsperren');
  assert.equal(await button(page,'Galerie').isEnabled(),true);
  assert.equal(await page.locator('.tile.add').count(),1);
  await page.mouse.move(2,2);
  const dotsVisible = () => page.locator('.more').evaluateAll(buttons =>
    buttons.map(btn => getComputedStyle(btn).opacity !== '0'));
  assert.deepEqual(await dotsVisible(), [false, false]);
  await page.locator('.photo').first().hover();
  assert.deepEqual(await dotsVisible(), [true, false]);
  await screenshot('Kachel-Hover');
  await page.locator('.caption').nth(1).hover();
  assert.deepEqual(await dotsVisible(), [false, true]);
  await page.locator('.more').nth(1).click();
  await page.mouse.move(2, 2);
  assert.deepEqual(await dotsVisible(), [false, true]);
  await page.locator('.options .menu').waitFor();
  await page.mouse.click(2, 2);
  assert.deepEqual(await dotsVisible(), [false, false]);
  await page.locator('.open').first().focus();
  await page.keyboard.press('Tab');
  assert.deepEqual(await dotsVisible(), [true, false]);
  await page.keyboard.press('Enter');
  await page.locator('.options .menu').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.options .menu').waitFor({state:'detached'});
  const touch = await browser.newPage({ hasTouch: true, viewport: {width: 390, height: 840} });
  await touch.goto(pathToFileURL('Vorschau.html').href);
  await touch.locator('.more').first().waitFor();
  assert.equal(await touch.locator('.more').first().evaluate(btn => getComputedStyle(btn).opacity), '1');
  await touch.locator('.more').first().tap();
  await touch.locator('.options .menu').waitFor({timeout:3000});
  await touch.close();
  console.log('Kachelmenüs: Maus, Tastatur und Touch OK');
  assert.equal(await page.locator('.demo-row').count(),0);
  const photoBox = root => root.locator('.photo').first().boundingBox();
  const originalBox = await photoBox(page);
  const originalHeight = (await page.locator('article').first().boundingBox()).height;
  const customImageCSS = '.rn-editor .rem-text img { border-radius: 8px; } img { border-radius: 8px !important; }';
  await page.addStyleTag({content:customImageCSS});
  assert.equal(await page.locator('.caption').count(),2);
  assert.equal(await page.locator('.caption svg').count(),0);
  assert.deepEqual(await page.locator('.caption').allTextContents(), await page.locator('.open').evaluateAll(buttons => buttons.map(btn => btn.getAttribute('aria-label'))));
  const corners = locator => locator.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomRightRadius,style.borderBottomLeftRadius];
  });
  assert.deepEqual(await corners(page.locator('.photo').first()), ['9px','9px','0px','0px']);
  assert.deepEqual(await corners(page.locator('.photo img').first()), ['9px','9px','0px','0px']);
  assert.deepEqual(await corners(page.locator('.caption').first()), ['0px','0px','9px','9px']);
  await page.evaluate(() => { const outside = document.createElement('img'); outside.id = 'outside-gallery'; document.body.appendChild(outside); });
  assert.deepEqual(await corners(page.locator('#outside-gallery')), ['8px','8px','8px','8px']);
  await page.locator('#outside-gallery').evaluate(el => el.remove());
  await settings(page).click();
  await button(page,'Dokumentenzeile einblenden').waitFor();
  assert.deepEqual(await page.locator('.settings-menu button').allTextContents(), [
    'Dokumentenzeile einblenden','Dokumententitel ausblenden','KachelgrößeMittel','Bilddarstellung','Bildvorschau bei Hover deaktivieren','Vorschaugröße','Galerie ausblenden','Galerie sperren','Galerie löschen'
  ]);
  assert.equal(await page.locator('.settings-menu hr').count(),1);
  assert.equal(await page.locator('.settings-menu hr + button').innerText(),'Galerie ausblenden');
  await screenshot('Einstellungen');
  await button(page,'Dokumententitel ausblenden').click();
  assert.equal(await page.locator('.caption').count(),0);
  assert.deepEqual(await photoBox(page),originalBox);
  assert.equal((await page.locator('article').first().boundingBox()).height,originalHeight-36);
  assert.equal(await page.locator('.photo').first().evaluate(el=>getComputedStyle(el).borderBottomLeftRadius),'9px');
  assert.deepEqual(await corners(page.locator('.photo img').first()), ['9px','9px','9px','9px']);
  await screenshot('Nur-Bilder');
  await page.locator('.photo').nth(1).hover();
  assert.deepEqual(await dotsVisible(), [false, true]);
  await page.mouse.move(2, 2);
  assert.deepEqual(await dotsVisible(), [false, false]);
  await toggle(page,'Dokumentenzeile einblenden');
  await page.locator('.demo-row').waitFor();
  await page.reload();
  await page.locator('.demo-row').waitFor();
  assert.equal(await page.locator('.caption').count(),0);
  await settings(page).click();
  await button(page,'Dokumententitel einblenden').waitFor();
  await screenshot('Mit-Dokumentenzeile');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.settings-menu').count(),0);
  await toggle(page,'Dokumentenzeile ausblenden');
  await toggle(page,'Dokumententitel einblenden');
  assert.deepEqual(await photoBox(page),originalBox);
  console.log('Vorschau: beide Einstellungen und unveränderte Bildmaße OK');
  await button(page, 'Galerie').click();
  await page.getByLabel('Galerietitel').fill('Verwerfen');
  await page.keyboard.press('Escape');
  await button(page, 'Galerie').waitFor();
  await button(page, 'Galerie').click();
  await page.getByLabel('Galerietitel').fill('Langer Titel '.repeat(30));
  await page.keyboard.press('Enter');
  await page.setViewportSize({width:280,height:510});
  await checkHeader(page);
  await page.locator('.gallery-header h2 button').click();
  await page.getByLabel('Galerietitel').fill('  ');
  await topAdd(page).click();
  await page.getByLabel('Dokumenttitel').waitFor();
  await button(page, 'Galerie').waitFor();
  await button(page, 'Abbrechen').click();
  await page.setViewportSize({width:1140,height:510});
  await button(page, 'Galerie').click();
  await page.getByLabel('Galerietitel').fill('Meine Sammlung');
  await page.keyboard.press('Enter');
  await button(page, 'Neues Dokument').click();
  await page.locator('input[type=file]').setInputFiles(file);
  await page.locator('.picker img').waitFor();
  assert.equal(await page.getByLabel('Dokumenttitel').inputValue(), 'Foto');
  await page.getByLabel('Dokumenttitel').fill('Mein Dokument');
  assert.equal(await page.getByRole('checkbox').count(), 0);
  await button(page, 'Erstellen').click();
  await button(page, 'Mein Dokument').click();
  assert.equal(await page.locator('details, summary').count(), 0);
  await page.locator('.detail h1 + img').waitFor();
  await page.getByLabel('Notizen').fill('Text im Test');
  await page.reload();
  await button(page, 'Meine Sammlung').waitFor();
  await button(page, 'Mein Dokument').click();
  assert.equal(await page.getByLabel('Notizen').inputValue(), 'Text im Test');
  await button(page, 'Meine Sammlung').click();
  await button(page, 'Optionen für Mein Dokument').click();
  await button(page, 'Umbenennen').click();
  await page.getByLabel('Dokumenttitel').fill('Umbenannt');
  await button(page, 'Speichern').click();
  await button(page, 'Optionen für Umbenannt').click();
  await displayOptions(page,'Bild ausfüllen');
  await button(page,'Bild dehnen').click();
  await page.reload();
  await button(page,'Umbenannt').locator('img[style*="fill"]').waitFor();
  await button(page,'Optionen für Umbenannt').click();
  await button(page,'Umbenennen').click();
  await button(page, 'Titelbild entfernen').click();
  await button(page,'Speichern').click();
  assert.equal(await button(page, 'Umbenannt').locator('img').count(), 0);
  await button(page, 'Helle Ansicht').click();
  for (const [method, title, expected] of [
    ['paste', '', ''],
    ['paste', 'Eigener Titel', 'Eigener Titel'],
    ['drop', '', 'Bild'],
  ]) {
    await button(page, 'Neues Dokument').click();
    const field = page.getByLabel('Dokumenttitel');
    await field.fill(title);
    const prevented = await (method === 'paste' ? field : page.locator('.picker')).evaluate(
      (target, { method, bytes }) => {
        const transfer = new DataTransfer();
        const name = method === 'paste' ? 'a89db77ec61cf3b0.png' : 'Bild.png';
        transfer.items.add(new File([new Uint8Array(bytes)], name, { type: 'image/png' }));
        transfer.setData('text/plain', name);
        return !target.dispatchEvent(
          method === 'paste'
            ? new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer })
            : new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
        );
      },
      { method, bytes: [...file.buffer] },
    );
    await page.locator('.picker img').waitFor();
    assert.equal(prevented, true);
    assert.equal(await field.inputValue(), expected);
    await button(page, 'Abbrechen').click();
  }
  for (const width of [280, 360, 470, 510, 622, 770, 910, 1150]) {
    await page.setViewportSize({ width, height: 520 });
    await checkHeader(page);
    const beforeSettings = await positions(page);
    await settings(page).click();
    assert.deepEqual(await positions(page),beforeSettings);
    const optionsBox=await page.locator('.settings-menu').boundingBox();
    assert.ok(optionsBox.x>=0 && optionsBox.x + optionsBox.width <= width);
    await button(page,'Bilddarstellung').click();
    assert.deepEqual(await positions(page),beforeSettings);
    await page.keyboard.press('Escape');
    const closedLayout = await positions(page);
    assert.deepEqual(closedLayout,beforeSettings);
    await button(page, 'Optionen für Landschaftsfotografie').click();
    const fits = await page.locator('.menu').evaluate((el) => {
      const menu = el.getBoundingClientRect(),
        card = el.closest('article'), tile = card.getBoundingClientRect(),
        gallery = card.closest('.gallery').getBoundingClientRect();
      return (
        document.documentElement.scrollWidth <= window.innerWidth &&
        menu.left >= 0 &&
        menu.right <= tile.right && menu.top > card.querySelector('.more').getBoundingClientRect().bottom &&
        el.scrollHeight === el.clientHeight
      );
    });
    if (width === 622 || width === 470) await screenshot('Menue-' + width);
    assert.ok(fits, 'Menu clipped at ' + width);
    assert.deepEqual(await positions(page),closedLayout);
    await page.keyboard.press('Escape');
    assert.deepEqual(await positions(page),closedLayout);
  }
  await page.setViewportSize({width:1140,height:570});
  await galleryMode(page,'Bild dehnen');
  await page.reload();
  assert.equal(await page.locator('.photo img:not([style*="fill"])').count(),0);
  assert.ok(await page.locator('.photo img').count()>=2);
  await askDocumentDelete(page,'Landschaftsfotografie');
  await page.keyboard.press('Escape');
  await button(page,'Landschaftsfotografie').waitFor();
  await askDocumentDelete(page,'Landschaftsfotografie');
  await button(page,'Löschen').click();
  await page.reload();
  assert.equal(await button(page,'Landschaftsfotografie').count(),0);
  await button(page,'Architektur der Moderne').waitFor();
  console.log('Browser-Vorschau OK');
  await askDelete(page);
  await button(page,'Löschen').click();
  await page.getByRole('status').waitFor();
  await page.reload();
  await page.getByRole('status').waitFor();
  assert.equal(await page.locator('.gallery').count(),0);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('remnote-gallery-demo-v1')).cards.length),0);
  const manifestResponse = await fetch(url + '/manifest.json');
  assert.equal(manifestResponse.status, 200);
  const {requiredScopes, id: pluginId} = await manifestResponse.json();
  assert.deepEqual(requiredScopes.filter(s => s.level === 'ReadCreateModifyDelete'), [
    { type: 'Powerup', powerupCode: 'bildergalerie', level: 'ReadCreateModifyDelete' },
    { type: 'Powerup', powerupCode: 'bildergalerie-dokument', level: 'ReadCreateModifyDelete' }
  ]);
  assert.equal((await fetch(url + '/src/Gallery.tsx')).status, 404);
  await page.goto(url + '/Vorschau.html');
  await page.evaluate(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });
  await page.evaluate(({url, requiredScopes, pluginId}) => {
    window.grantedScopes = requiredScopes;
    window.calls = [];
    window.invalidCSS = [];
    window.docs = {
      a: { _id: 'a', text: [], parent: null, children: [] },
      b: { _id: 'b', text: ['Schule'], parent: null, children: [] },
    };
    window.focusId = 'a';
    window.counter = 0;
    window.storage = {};
    window.synced = {};
    window.pluginSettings = {};
    window.galleryId = 'a';
    // RemNote mounts one container per Rem. Sibling containers can be recycled in any order.
    window.folded = {};
    window.drawRows = () => {
      if (galleryId !== 'first') return;
      const container = document.getElementById('gallery-container');
      container.querySelectorAll('.native-child').forEach(el => el.remove());
      for (const child of Object.values(docs).filter(d => d.parent === galleryId)) {
        const node = document.createElement('div');
        node.className = 'container-node native-child';
        node.dataset.containerNodeId = 'node-' + child._id;
        node.dataset.remContainerId = child._id;
        node.hidden = !!folded[galleryId];
        const content = document.createElement('div');
        content.dataset.nodeId = 'node-' + child._id;
        content.style.minHeight = '28px';
        const line = document.createElement('div');
        line.className = 'rem rn-editor__rem';
        line.dataset.remId = child._id;
        line.textContent = child.text[0] || 'Untitled Document';
        content.appendChild(line);
        node.appendChild(content);
        if (window.reverseMount) container.prepend(node);
        else container.appendChild(node);
      }
    };
    function reply(target, extra) {
      target.postMessage({ isIntendedForRemNoteAPIPlugin: true, ...extra }, '*');
    }
    window.action = () =>
      reply(document.querySelector('#index').contentWindow, { callbackId: 'galerie-einfuegen' });
    addEventListener('message', (evt) => {
      const d = evt.data;
      if (!d?.isIntendedForRemNoteAPIMain) return;
      const { methodName: m, args: a, messageId } = d;
      const id = a.remId,
        doc = docs[id];
      calls.push([m, a]);
      let response;
      switch (m.split('.').pop()) {
        case 'broadcast':
          for (const widget of document.querySelectorAll('iframe')) {
            reply(widget.contentWindow, { eventId: 'messaging.broadcast', args: { message: a.message } });
          }
          break;
        case 'registerCSS': {
          // Local RemNote plugins may only contribute CSS from the index.
          if (evt.source !== document.querySelector('#index').contentWindow) {
            window.invalidCSS.push(a.id);
            break;
          }
          const sheet = document.getElementById('css-'+a.id)||document.createElement('style');
          sheet.id = 'css-'+a.id;
          sheet.textContent = a.css;
          document.head.appendChild(sheet);
          break;
        }
        case 'toHTML':
          response = a.richText[0].url === '%LOCAL_FILE%resolved'
            ? '<img width="23" height="15" src="https://gallery.invalid/resolved.png">'
            : '';
          break;
        case 'createFakeEmbedComponent': {
          // Model RemNote's out-of-frame rendering, with an oversized document image.
          const host = document.createElement('div');
          host.id = a.id;
          host.dataset.embed = 'true';
          if (evt.source === document.querySelector('#bildvorschau')?.contentWindow) host.dataset.zoom = 'true';
          host.style.position = 'absolute';
          host.style.left = a.left + 'px';
          host.style.top = a.top + 'px';
          const rich = document.createElement('div');
          rich.className = a.externalProps.className;
          rich.innerHTML = '<div style="width:29px;height:20px;border-radius:8px"><img style="width:1400px;height:900px;margin-left:90px;border-radius:8px"/></div>';
          rich.querySelector('img').src = window.testImage;
          host.appendChild(rich);
          document.body.appendChild(host);
          break;
        }
        case 'updateFakeEmbedComponentRect': {
          const host = document.getElementById(a.id);
          for (const prop of ['width', 'height', 'top', 'left']) {
            if (host && typeof a[prop] === 'number') host.style[prop] = a[prop] + 'px';
          }
          break;
        }
        case 'updateFakeEmbedExternalProps': {
          const rich = document.getElementById(a.id)?.firstChild;
          if (rich) rich.className = a.externalProps.className;
          break;
        }
        case 'unmountFakeEmbedComponent':
          document.getElementById(a.id)?.remove();
          break;
        case 'askToActivate':
          reply(evt.source, {
            eventId: 'onActivate',
            args: {
              rootURL: url + '/',
              widgetInstanceId: 'test',
              inSandbox: true,
              styleSheetHREFs: [],
              widgetOptions: { dimensions: { height: 'auto', width: '100%' } },
            },
          });
          reply(evt.source, { eventId: 'setDarkMode', args: { darkMode: true } });
          break;
        case 'getFocusedRem':
          response = docs[focusId];
          break;
        case 'registerStringSetting':
        case 'registerBooleanSetting':
        case 'registerDropdownSetting':
        case 'registerNumberSetting':
          if (evt.source === document.querySelector('#index').contentWindow)
            pluginSettings[a.id] ??= a.defaultValue;
          break;
        case 'getSetting':
          response = pluginSettings[a.settingId];
          break;
        case 'getWidgetContext':
          response = evt.source === document.querySelector('#kachelmenue, #galeriemenue, #bildvorschau')?.contentWindow
            ? { floatingWidgetId: window.popupId, widgetInstanceId: 88 }
            : { remId: galleryId, widgetInstanceId: window.withOverlay ? 77 : undefined };
          break;
        case 'getDimensions':
          if (a.widgetInstanceId === 77) response = document.querySelector('#galerie').getBoundingClientRect().toJSON();
          break;
        case 'openFloatingWidget': {
          window.popupId = response = String(Math.random());
          window.mount(a.fileName);
          const overlay = document.getElementById(a.fileName);
          const config = calls.find(([name,args])=>name.endsWith('registerWidget') && args.fileName===a.fileName)[1];
          Object.assign(overlay.style,{position:'absolute',zIndex:'50',width:config.options.dimensions.width+'px',
            left:a.position.left+'px', top:a.position.top+'px'});
          break;
        }
        case 'isFloatingWidgetOpen':
          response = a.floatingWidgetId === window.popupId && !!document.querySelector('#kachelmenue, #galeriemenue, #bildvorschau');
          break;
        case 'setFloatingWidgetPosition':
          Object.assign(document.querySelector('#kachelmenue, #galeriemenue, #bildvorschau').style,{left:a.position.left+'px',top:a.position.top+'px'});
          break;
        case 'closeFloatingWidget':
          if (a.floatingWidgetId === window.popupId) {
            document.querySelector('#kachelmenue, #galeriemenue, #bildvorschau')?.remove();
            document.querySelectorAll('[data-zoom]').forEach(node => node.remove());
          }
          break;
        case 'findOne':
          response = doc;
          break;
        case 'isDocument':
          response = doc.isDocument;
          break;
        case 'getChildrenRem':
          response = Object.values(docs).filter((x) => x.parent === id).sort((a, b) => (a.order || 0) - (b.order || 0));
          break;
        case 'siblingRem':
          response = Object.values(docs).filter(x => x.parent === doc.parent && x._id !== id).sort((a,b) => (a.order||0)-(b.order||0));
          break;
        case 'positionAmongstSiblings':
          response = Object.values(docs).filter(x => x.parent === doc.parent).sort((a,b) => (a.order||0)-(b.order||0)).findIndex(x => x._id === id);
          break;
        case 'createRem': {
          const created = counter++ === 0 ? 'newdoc' : 'rem' + counter;
          response = docs[created] = { _id: created, text: [] };
          break;
        }
        case 'setText':
          if (window.rejectImage && a.text[0]?.i === 'i') {
            reply(evt.source, { messageId, error: 'Simulated image rejection' });
            return;
          }
          doc.text = a.text;
          break;
        case 'setIsDocument':
          doc.isDocument = a.isDocument;
          if (doc.parent === galleryId) {
            folded[galleryId] = false;
            drawRows();
          }
          break;
        case 'collapse':
        case 'expand':
        case 'setIsCollapsed':
          if (!docs[a.portalId]) break;
          folded[id] = a.isCollapsed ?? m.endsWith('.collapse');
          if (id === galleryId) drawRows();
          break;
        case 'isCollapsed':
          response = !!docs[a.portalId] && !!folded[id];
          break;
        case 'setParent':
          doc.parent = a.parentId;
          if (doc.parent === 'first') {
            drawRows();
            const line = document.querySelector('#gallery-container [data-rem-container-id="'+id+'"]');
            window.heightAtInsertion = line.getBoundingClientRect().height;
          }
          if (doc.code === 'dv' && Number.isInteger(a.positionAmongstSiblings)) {
            const siblings = Object.values(docs).filter(child => child.parent === doc.parent && child._id !== id)
              .sort((a,b) => (a.order||0)-(b.order||0));
            siblings.splice(a.positionAmongstSiblings, 0, doc);
            siblings.forEach((child,index) => child.order = index);
          } else doc.order = a.positionAmongstSiblings === 0 ? -counter : counter;
          break;
        case 'hasPowerup':
          response = doc.code === a.powerupCode;
          break;
        case 'remove': {
          const canDelete = window.grantedScopes.some(scope =>
            scope.level === 'ReadCreateModifyDelete' &&
            (scope.type === 'All' || (scope.type === 'Powerup' && scope.powerupCode === doc.code)));
          if (!canDelete) {
            reply(evt.source, { messageId, error: "No scope has permission level of at least 'ReadCreateModifyDelete'." });
            return;
          }
          function removeTree(key) {
            for (const child of Object.values(docs).filter(item => item.parent === key))
              removeTree(child._id);
            delete docs[key];
          }
          removeTree(id);
          if (id === galleryId) document.querySelector('#gallery-container')?.remove();
          break;
        }
        case 'addPowerup':
          doc.code = a.powerupCode;
          break;
        case 'removePowerup':
          if (doc.code === a.powerupCode) delete doc.code;
          break;
        case 'setLocal':
          storage[a.key] = a.value;
          break;
        case 'getLocal':
          response = storage[a.key];
          break;
        case 'setSynced':
          synced[a.key] = a.value;
          break;
        case 'getSynced':
          response = synced[a.key];
          break;
        case 'openRemAsPage':
          window.opened = id;
          break;
        case 'updateWidgetContainerDimension': {
          const frame = [...document.querySelectorAll('iframe')].find(
            (x) => x.contentWindow === evt.source,
          );
          if (frame) frame.style.height = a.height + 'px';
          if (frame?.id === 'bildvorschau') frame.style.width = a.width + 'px';
          break;
        }
      }
      reply(evt.source, { messageId, response });
    });
    window.mount = (name) => {
      const f = document.createElement('iframe');
      f.id = name;
      f.src = url + '/?widgetName=' + name + '&pluginId=' + pluginId;
      f.style = 'width:100%;height:1px;border:none;display:block';
      if(name==='galerie') {
        document.querySelector('#gallery-container')?.remove();
        const container=document.createElement('div');
        container.id='gallery-container';
        container.innerHTML='<div class="container-node" data-container-node-id="node" data-rem-container-id="'+galleryId+'"><div data-node-id="node" style="min-height:28px"><div class="rem rn-editor__rem" data-rem-id="'+galleryId+'">● Galerie</div></div><div data-plugin-node-id="node"></div><div class="flattened-children-node" data-children-node-id="node"></div></div>';
        container.querySelector('[data-plugin-node-id]').appendChild(f);
        document.body.appendChild(container);
        drawRows();
      } else document.body.appendChild(f);
    };
    mount('index');
  }, {url, requiredScopes, pluginId});
  await page.waitForFunction(() => calls.some((c) => c[0].endsWith('registerCommand')));
  const config = await page.evaluate(() => calls.find((c) => c[0].endsWith('registerWidget') && c[1].fileName==='galerie')[1]);
  assert.ok(await page.evaluate(() => calls.some(([m,a])=>m.endsWith('registerWidget') && a.location==='FloatingWidget' && a.fileName==='kachelmenue')));
  assert.equal(config.location, 'UnderRemEditor');
  assert.equal(config.options.powerupFilter, 'bildergalerie');
  assert.deepEqual(await page.evaluate(() => pluginSettings),{
    'gallery-default-title':'Galerie',
    'gallery-default-tile-size':'medium',
    'gallery-default-show-row':false, 'gallery-default-show-titles':true, 'gallery-default-hover-preview':true,
    'gallery-default-tiles-hidden':false, 'gallery-default-locked':false, 'gallery-default-image-mode':'cover',
    'gallery-default-divider-above':false, 'gallery-default-divider-below':false,
    'gallery-tile-small-width':160, 'gallery-tile-small-height':128,
    'gallery-tile-medium-width':208, 'gallery-tile-medium-height':154,
    'gallery-tile-large-width':320, 'gallery-tile-large-height':218,
    'gallery-preview-width':600, 'gallery-preview-height':400,
  });
  const titleSetting = await page.evaluate(() => calls.find(([m])=>m.endsWith('.registerStringSetting'))[1]);
  assert.equal(titleSetting.title,'Standard-Galerietitel');
  assert.equal(titleSetting.defaultValue,'Galerie');
  const dropdown = await page.evaluate(() => calls.find(([m])=>m.endsWith('.registerDropdownSetting'))[1]);
  assert.equal(dropdown.title,'Kachelgröße für neue Galerien');
  assert.deepEqual(dropdown.options.map(o => [o.label,o.value]), [
    ['Klein','small'], ['Mittel','medium'], ['Groß','large'],
  ]);
  const imageDropdown = await page.evaluate(() => calls.find(([m,a])=>m.endsWith('.registerDropdownSetting') && a.id==='gallery-default-image-mode')[1]);
  assert.deepEqual(imageDropdown.options.map(o => [o.label,o.value]), [['Einpassen','contain'],['Ausfüllen','cover'],['Dehnen','fill']]);
  // Match RemNote's wrapping flex rows and unequal label lengths. The right edge
  // of each control should coincide, without styling unrelated setting rows.
  const alignment = await page.evaluate(() => {
    const pane = document.createElement('div');
    pane.style.cssText = 'position:absolute;top:0;left:0;font:14px sans-serif';
    const settings = calls.filter(([m])=>/\.register(Number|Dropdown|String|Boolean)Setting$/.test(m)).map(([,s])=>s);
    for (const setting of [...settings, {title:'Andere Einstellung',description:'Fremdes Plugin'}]) {
      const row = document.createElement('div');
      row.className = 'rn-settings__setting settings-page__option';
      row.dataset.cy = setting.title;
      row.style.display = 'flex';
      row.innerHTML = '<div hidden></div><div style="display:flex;flex-wrap:wrap;gap:16px;flex-grow:1">' +
        '<div class="settings-page__text" style="flex:1 1 auto"><strong></strong><div></div></div>' +
        (setting.options ? '<span style="display:flex"><button>Mittel</button></span>' :
          typeof setting.defaultValue === 'string' ? '<span style="display:flex"><input type="text" style="min-width:180px"></span>' :
          typeof setting.defaultValue === 'boolean' ? '<button role="switch" style="width:38px">An</button>' :
          '<span class="rn-number-input" style="display:flex;flex-direction:column-reverse"><div style="min-width:120px;display:flex"><input type="number" style="min-width:0;width:100%"></div></span>') +
        '</div>';
      row.querySelector('strong').textContent = setting.title;
      row.querySelector('.settings-page__text > div').textContent = setting.description;
      pane.appendChild(row);
    }
    document.body.appendChild(pane);
    const outside = getComputedStyle(pane.lastElementChild.lastElementChild).display;
    const sizes = [280,420,780].map(width => {
      pane.style.width = width+'px';
      const controls = [...pane.querySelectorAll('.settings-page__text + *')].slice(0,settings.length)
        .map(el => el.matches('button') ? el : el.firstElementChild);
      return controls.map(control=>Math.round(control.getBoundingClientRect().right - pane.getBoundingClientRect().right));
    });
    pane.remove();
    return {outside,sizes};
  });
  assert.equal(alignment.outside,'flex');
  for (const positions of alignment.sizes) assert.deepEqual(positions,Array(18).fill(0));
  console.log('Alle achtzehn Plugin-Felder bei 280, 420 und 780 px rechtsbündig, andere Einstellungen unverändert');
  await page.evaluate(() => window.action());
  await page.waitForFunction(() => docs.a.code === 'bildergalerie');
  assert.equal(await page.evaluate(() => docs.a.text[0]), 'Galerie');
  assert.equal(await page.evaluate(() => synced['gallery-title-v1-a']), 'Galerie');
  const savedViewDefaults = id => page.evaluate(id => {
    const {showRow,showTitles,hoverPreview,tilesHidden,locked,initialImageMode} = synced['gallery-display-v1-'+id];
    return {showRow,showTitles,hoverPreview,tilesHidden,locked,initialImageMode};
  },id);
  const originalDefaults = {showRow:false,showTitles:true,hoverPreview:true,tilesHidden:false,locked:false,initialImageMode:'cover'};
  const selectedDefaults = {showRow:true,showTitles:false,hoverPreview:false,tilesHidden:true,locked:true,initialImageMode:'contain'};
  assert.deepEqual(await savedViewDefaults('a'), originalDefaults);
  await page.evaluate(src => {
    Object.assign(pluginSettings, {
      'gallery-default-show-row':true, 'gallery-default-show-titles':false, 'gallery-default-hover-preview':false,
      'gallery-default-tiles-hidden':true, 'gallery-default-locked':true, 'gallery-default-image-mode':'contain',
    });
    docs.viewDefaults = {_id:'viewDefaults',text:[],parent:null,children:[]};
    docs.viewDefaultCard = {_id:'viewDefaultCard',parent:'viewDefaults',text:['Ansichtstest'],isDocument:true,children:[]};
    docs.viewDefaultImage = {_id:'viewDefaultImage',parent:'viewDefaultCard',text:[{i:'i',url:src}],children:[]};
    window.focusId = 'viewDefaults';
    action();
  },'data:image/png;base64,' + file.buffer.toString('base64'));
  await page.waitForFunction(() => docs.viewDefaults.code === 'bildergalerie');
  assert.deepEqual(await savedViewDefaults('viewDefaults'), selectedDefaults);
  assert.deepEqual(await savedViewDefaults('a'), originalDefaults);
  await page.evaluate(() => { window.galleryId='viewDefaults'; mount('galerie'); });
  const defaultsRoot = page.frameLocator('#galerie');
  const defaultsHeader = defaultsRoot.locator('.gallery-heading');
  await button(defaultsHeader,'Galerie einblenden').waitFor();
  assert.equal(await defaultsRoot.locator('.grid').count(),0);
  assert.equal(await defaultsHeader.locator('.gallery-status[data-active]').count(),2);
  await page.evaluate(() => {
    Object.assign(pluginSettings, {
      'gallery-default-show-row':false, 'gallery-default-show-titles':true, 'gallery-default-hover-preview':true,
      'gallery-default-tiles-hidden':false, 'gallery-default-locked':false, 'gallery-default-image-mode':'fill',
    });
    mount('galerie');
  });
  await button(defaultsHeader,'Galerie einblenden').waitFor();
  assert.deepEqual(await savedViewDefaults('viewDefaults'), selectedDefaults);
  await button(defaultsHeader,'Galerie einblenden').click();
  await button(defaultsRoot,'Ansichtstest').locator('img[style*="contain"]').waitFor();
  assert.equal(await defaultsRoot.locator('.caption').count(),0);
  assert.equal(await defaultsRoot.locator('.tile.add').count(),0);
  await settings(defaultsRoot).click();
  await button(defaultsRoot.locator('.settings-menu'),'Dokumentenzeile ausblenden').waitFor();
  await button(defaultsRoot.locator('.settings-menu'),'Bildvorschau bei Hover aktivieren').waitFor();
  await defaultsRoot.locator('.settings-menu button').first().press('Escape');
  await button(defaultsRoot,'Optionen für Ansichtstest').click();
  await displayOptions(defaultsRoot,'Bild einpassen');
  await button(defaultsRoot,'Bild dehnen').click();
  await button(defaultsRoot,'Ansichtstest').locator('img[style*="fill"]').waitFor();
  assert.equal(await page.evaluate(() => storage['gallery-image-modes-v1-viewDefaults'].overrides.viewDefaultCard),'fill');
  await page.evaluate(() => {
    docs.nextDefaults = {_id:'nextDefaults',text:[],parent:null,children:[]};
    window.focusId = 'nextDefaults';
    action();
  });
  await page.waitForFunction(() => docs.nextDefaults.code === 'bildergalerie');
  assert.deepEqual(await savedViewDefaults('nextDefaults'), {...originalDefaults,initialImageMode:'fill'});
  await page.evaluate(() => {
    Object.assign(pluginSettings, {
      'gallery-default-show-row':'invalid', 'gallery-default-show-titles':null, 'gallery-default-hover-preview':7,
      'gallery-default-tiles-hidden':'false', 'gallery-default-locked':{}, 'gallery-default-image-mode':'invalid',
    });
    docs.invalidDefaults = {_id:'invalidDefaults',text:[],parent:null,children:[]};
    window.focusId = 'invalidDefaults';
    action();
  });
  await page.waitForFunction(() => docs.invalidDefaults.code === 'bildergalerie');
  assert.deepEqual(await savedViewDefaults('invalidDefaults'), originalDefaults);
  await page.evaluate(() => {
    for (const id of ['viewDefaults','viewDefaultCard','viewDefaultImage','nextDefaults','invalidDefaults']) delete docs[id];
    Object.assign(pluginSettings, {
      'gallery-default-show-row':false, 'gallery-default-show-titles':true, 'gallery-default-hover-preview':true,
      'gallery-default-tiles-hidden':false, 'gallery-default-locked':false, 'gallery-default-image-mode':'cover',
    });
    // The following regression tests exercise a gallery created before the new defaults existed.
    delete synced['gallery-display-v1-a'].initialImageMode;
    window.galleryId = window.focusId = 'a';
    document.getElementById('gallery-container').remove();
  });
  console.log('Standardansicht: fünf Schalter, Bilddarstellung, spätere Änderungen, ungültige Einstellungen und bestehende Galerien OK');
  // Native divider Rems belong to the same parent as their gallery, rather than
  // appearing inside the widget or becoming gallery documents.
  const createDividerGallery = async (name, above, below, existingAbove = false) => {
    const parent = name + 'Parent';
    await page.evaluate(({name,parent,above,below,existingAbove}) => {
      pluginSettings['gallery-default-divider-above'] = above;
      pluginSettings['gallery-default-divider-below'] = below;
      docs[parent] = {_id:parent,text:['Testdokument'],parent:null};
      docs[name+'Before'] = {_id:name+'Before',parent,text:existingAbove?[]:['Vorher'],code:existingAbove?'dv':undefined,order:0};
      docs[name] = {_id:name,parent,text:[],children:[],order:1};
      docs[name+'After'] = {_id:name+'After',parent,text:['Nachher'],order:2};
      window.counter = 3000 + Object.values(docs).filter(d => d.code === 'dv').length * 10;
      window.focusId = name;
      action();
    },{name,parent,above,below,existingAbove});
    const count = 3 + Number(above && !existingAbove) + Number(below);
    await page.waitForFunction(({name,parent,count}) => docs[name].code === 'bildergalerie' &&
      Object.values(docs).filter(d => d.parent === parent).length === count, {name,parent,count});
    const rows = await page.evaluate(parent => Object.values(docs).filter(d => d.parent === parent)
      .sort((a,b) => a.order-b.order).map(d => ({id:d._id, code:d.code ?? '', text:d.text})),parent);
    const expected = [existingAbove?'dv':'', ...(above && !existingAbove?['dv']:[]), 'bildergalerie', ...(below?['dv']:[]), ''];
    assert.deepEqual(rows.map(row => row.code), expected);
    assert.ok(rows.filter(row => row.code === 'dv').every(row => row.text.length === 0));
    assert.equal(await page.evaluate(name => Object.values(docs).some(d => d.parent === name && d.code === 'dv'),name),false);
    return rows;
  };
  await createDividerGallery('dividerBoth',true,true);
  await createDividerGallery('dividerAboveOnly',true,false);
  await createDividerGallery('dividerBelowOnly',false,true);
  await createDividerGallery('dividerNeither',false,false);
  const reused = await createDividerGallery('dividerExisting',true,true,true);
  assert.equal(reused[0].id,'dividerExistingBefore');
  const beforeRepeat = await page.evaluate(() => JSON.stringify(docs));
  const repeatCallOffset = await page.evaluate(() => calls.length);
  await page.evaluate(() => { window.focusId='dividerExisting'; action(); });
  await page.waitForFunction(offset => calls.slice(offset).some(([method,args]) => method.endsWith('hasPowerup') && args.remId === 'dividerExisting'), repeatCallOffset);
  assert.equal(await page.evaluate(() => JSON.stringify(docs)), beforeRepeat);
  await page.evaluate(() => {
    for (const doc of Object.values(docs)) {
      if (doc._id.startsWith('divider') || (typeof doc.parent === 'string' && doc.parent.startsWith('divider'))) delete docs[doc._id];
    }
    pluginSettings['gallery-default-divider-above'] = pluginSettings['gallery-default-divider-below'] = false;
    window.focusId=window.galleryId='a';
    window.counter=0;
  });
  console.log('Native RemNote-Trennlinien: oberhalb, unterhalb, beide, keine, vorhandene Linie und erneutes Einfügen OK');
  await page.evaluate(() => {
    pluginSettings['gallery-default-title'] = '  Meine Bilder  ';
    docs.titleTest = { _id:'titleTest', text:[], parent:null, children:[] };
    window.focusId = 'titleTest';
    action();
  });
  await page.waitForFunction(() => docs.titleTest.code === 'bildergalerie');
  assert.deepEqual(await page.evaluate(() => [docs.titleTest.text[0],synced['gallery-title-v1-titleTest'],synced['gallery-title-v1-a']]),
    ['Meine Bilder','Meine Bilder','Galerie']);
  await page.evaluate(() => {
    pluginSettings['gallery-default-title'] = 'Andere Galerie';
    docs.withText = { _id:'withText', text:['Eigene Notiz'], parent:null, children:[] };
    window.focusId = 'withText';
    action();
  });
  await page.waitForFunction(() => docs.withText.code === 'bildergalerie');
  assert.deepEqual(await page.evaluate(() => [docs.withText.text[0],synced['gallery-title-v1-withText'],synced['gallery-title-v1-titleTest']]),
    ['Eigene Notiz','Andere Galerie','Meine Bilder']);
  await page.evaluate(() => { window.galleryId = 'titleTest'; mount('galerie'); });
  const titleTestRoot = page.frameLocator('#galerie');
  await button(titleTestRoot,'Meine Bilder').waitFor();
  await page.evaluate(() => {
    pluginSettings['gallery-default-title'] = '   ';
    docs.emptyTitle = { _id:'emptyTitle', text:[], parent:null, children:[] };
    window.focusId = 'emptyTitle';
    action();
  });
  await page.waitForFunction(() => docs.emptyTitle.code === 'bildergalerie');
  assert.equal(await page.evaluate(() => synced['gallery-title-v1-emptyTitle']), 'Galerie');
  await page.evaluate(() => {
    for (const id of ['titleTest','withText','emptyTitle']) delete docs[id];
    pluginSettings['gallery-default-title'] = 'Galerie';
    window.galleryId = window.focusId = 'a';
    document.getElementById('gallery-container').remove();
  });
  console.log('Standard-Galerietitel: neue Galerien, bestehende Titel, leere Eingabe und vorhandener Rem-Text OK');
  const savedSize = id => page.evaluate(id => synced['gallery-display-v1-'+id]?.hoverSize,id);
  const savedTileSize = id => page.evaluate(id => synced['gallery-display-v1-'+id]?.tileSize,id);
  assert.equal(await savedTileSize('a'),'medium');
  for (const size of ['small','large']) {
    await page.evaluate(size => {
      pluginSettings['gallery-default-tile-size'] = size;
      docs[size] = { _id:size, text:[], parent:null, children:[] };
      window.focusId = size;
      action();
    },size);
    await page.waitForFunction(size => docs[size].code === 'bildergalerie',size);
    assert.equal(await savedTileSize(size),size);
  }
  assert.equal(await savedTileSize('small'),'small');
  assert.equal(await savedTileSize('a'),'medium');
  await page.evaluate(() => {
    delete docs.small;
    delete docs.large;
    pluginSettings['gallery-default-tile-size'] = 'invalid';
  });
  assert.deepEqual(await savedSize('a'),{width:600,height:400});
  await page.evaluate(() => {
    pluginSettings['gallery-preview-width'] = -5;
    pluginSettings['gallery-preview-height'] = '510';
    docs.invalid = { _id:'invalid', text:[], parent:null, children:[] };
    window.focusId = 'invalid';
    action();
  });
  await page.waitForFunction(() => docs.invalid.code === 'bildergalerie');
  assert.equal(await savedTileSize('invalid'),'medium');
  console.log('Standard-Kachelgröße für neue Galerien, bisherige Größen und ungültige Auswahl OK');
  assert.deepEqual(await savedSize('invalid'),{width:600,height:510});
  await page.evaluate(() => {
    delete docs.invalid;
    pluginSettings['gallery-default-tile-size'] = 'medium';
    pluginSettings['gallery-preview-width'] = 600;
    pluginSettings['gallery-preview-height'] = 400;
    window.focusId = 'b';
    action();
  });
  await page.waitForFunction(() => docs.b.code === 'bildergalerie');
  assert.equal(await page.evaluate(() => docs.b.text[0]), 'Schule');
  await page.setViewportSize({ width: 640, height: 400 });
  const root = page.frameLocator('#galerie');
  await page.evaluate(() => {
    pluginSettings['gallery-preview-width'] = 820;
    pluginSettings['gallery-preview-height'] = 540;
    docs.first = { _id:'first', text:[], parent:null, children:[] };
    window.counter = 900;
    window.focusId = window.galleryId = 'first';
    action();
  });
  await page.waitForFunction(() => docs.first.code === 'bildergalerie');
  assert.deepEqual(await savedSize('first'),{width:820,height:540});
  await page.evaluate(() => {
    pluginSettings['gallery-default-tile-size'] = 'large';
    pluginSettings['gallery-preview-width'] = 960;
    pluginSettings['gallery-preview-height'] = 700;
    mount('galerie');
  });
  await settings(root).click();
  await (await sizeEditor(root,[820,540])).save(710,490);
  await page.waitForFunction(() => synced['gallery-display-v1-first'].hoverSize.width === 710);
  const nativeRows = page.locator('#gallery-container .native-child');
  const visibleRows = page.locator('#gallery-container .native-child:visible');
  const addCard = async (label, header) => {
    await (header ? topAdd(root) : button(root,'Neues Dokument')).click();
    await root.getByLabel('Dokumenttitel').fill(label);
    await button(root,'Erstellen').click();
    await button(root,label).waitFor();
  };
  await addCard('Erstes Dokument',false);
  assert.equal(await nativeRows.count(),1);
  await nativeRows.first().waitFor({state:'hidden',timeout:2500});
  assert.equal(await page.evaluate(() => heightAtInsertion), 0);
  await page.waitForFunction(() => folded.first === true);
  await addCard('Zweites Dokument',true);
  await page.waitForFunction(() => folded.first === true);
  await nativeRows.last().waitFor({state:'hidden',timeout:3000});
  assert.equal(await visibleRows.count(),0);
  assert.equal(await root.locator('.tile:not(.add)').count(),2);
  const cardTitles = () => root.locator('.open').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')));
  const initialDocs = await page.evaluate(() => JSON.stringify(docs));
  await button(root,'Erstes Dokument').dragTo(button(root,'Zweites Dokument'), { targetPosition: { x: 150, y: 40 } });
  await page.waitForFunction(() => synced['gallery-card-order-v1-first']?.join(',') === 'rem902,rem901');
  assert.deepEqual(await cardTitles(), ['Zweites Dokument','Erstes Dokument']);
  assert.equal(await page.evaluate(() => JSON.stringify(docs)), initialDocs);
  await page.evaluate(() => mount('galerie'));
  await button(root,'Erstes Dokument').waitFor();
  assert.deepEqual(await cardTitles(), ['Zweites Dokument','Erstes Dokument']);
  await toggle(root,'Galerie sperren');
  await root.locator('.open[draggable=false]').first().waitFor();
  await button(root,'Galerie entsperren').click();
  await root.locator('.open[draggable=true]').first().waitFor();
  console.log('Drag & Drop in RemNote: Reihenfolge gespeichert, nach Neuladen erhalten, Dokumente unverändert und Sperre OK');
  await button(root,'Optionen für Erstes Dokument').click();
  await (await sizeEditor(root,[710,490])).save(320,210);
  await page.waitForFunction(() => synced['gallery-display-v1-first'].hoverOverrides?.rem901?.width === 320);
  // An existing gallery from the previous test build can still be expanded on load.
  await page.evaluate(() => {
    folded.first = false;
    const otherEditor = document.createElement('div');
    otherEditor.id = 'other-editor';
    otherEditor.appendChild(document.querySelector('.native-child').cloneNode(true));
    otherEditor.firstChild.hidden = false;
    document.body.appendChild(otherEditor);
    mount('galerie');
  });
  await button(root,'Zweites Dokument').waitFor();
  await page.waitForFunction(() => folded.first === true);
  assert.equal(await visibleRows.count(),0);
  assert.equal(await page.locator('#other-editor .native-child').isVisible(),true);
  await page.locator('#other-editor').evaluate(el => el.remove());
  await settings(root).click();
  const changedGallery = await sizeEditor(root,[710,490]);
  await button(changedGallery.form,'Standard · 820 × 540').click();
  await page.waitForFunction(() => synced['gallery-display-v1-first'].hoverSize.width === 820);
  assert.deepEqual(await savedSize('a'),{width:600,height:400});
  await button(root,'Optionen für Erstes Dokument').click();
  const changedTile = await sizeEditor(root,[320,210]);
  await button(changedTile.form,'Galeriegröße übernehmen').click();
  await page.waitForFunction(() => !synced['gallery-display-v1-first'].hoverOverrides.rem901);
  await button(root,'Optionen für Erstes Dokument').click();
  const inheritedTile = await sizeEditor(root,[820,540]);
  await button(inheritedTile.form,'Speichern').click();
  await inheritedTile.form.waitFor({state:'detached'});
  console.log('Plugin-Standard, getrennte Galerien, Kachel-Ausnahme und Zurücksetzen nach Neuladen OK');
  const pickTileSize = async (before, after, size, floating = false) => {
    const menuRoot = floating ? page.frameLocator('#galeriemenue') : root;
    await settings(root).click();
    await button(menuRoot,'Kachelgröße').click();
    assert.deepEqual(await menuRoot.locator('.settings-menu [aria-pressed]').allTextContents(),['Klein','Mittel','Groß']);
    assert.equal(await button(menuRoot,before).getAttribute('aria-pressed'),'true');
    await button(menuRoot,after).click();
    await root.locator('.gallery[data-tile-size="'+size+'"]').waitFor();
    assert.equal(await page.evaluate(()=>synced['gallery-display-v1-first'].tileSize),size);
  };
  const checkTiles = async (width,height) => {
    await page.waitForFunction(([w,h]) => {
      const tiles = document.querySelector('#galerie').contentDocument.querySelectorAll('.tile');
      return tiles.length === 3 && Array.from(tiles).every(t => t.offsetWidth === w && t.offsetHeight === h);
    }, [width,height], {timeout:3000});
  };
  const setTileField = async (key,value) => page.evaluate(([key,value]) => {
    const listenerKey = 'gallery-tile-' + key;
    pluginSettings[listenerKey] = value;
    document.querySelector('#galerie').contentWindow.postMessage({
      isIntendedForRemNoteAPIPlugin:true, eventId:'setting.changed', listenerKey, args:{},
    }, '*');
  }, [key,value]);
  const checkSidebar = async (w,h) => {
    const original = page.viewportSize();
    for (const width of [1378,1078,original.width]) {
      await page.setViewportSize({width,height:original.height});
      await checkTiles(w,h);
    }
  };
  const originalTiles = await positions(root);
  await pickTileSize('Mittel','Klein','small');
  await checkTiles(160,128);
  const firstOptions = button(root,'Optionen für Erstes Dokument');
  await firstOptions.click();
  const firstMenu = await root.locator('.options .menu').boundingBox();
  assert.ok(firstMenu.x >= (await root.locator('.gallery').boundingBox()).x && firstMenu.width === 210);
  await button(root,'Dokument löschen').click();
  const dialog = root.locator('.document-confirm');
  await dialog.waitFor();
  assert.ok(await dialog.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth));
  await button(dialog,'Abbrechen').click();
  await setTileField('small-width',172);
  await checkTiles(172,128);
  await setTileField('small-height',145);
  await checkSidebar(172,145);
  await toggle(root,'Dokumententitel ausblenden');
  await checkTiles(172,109);
  await toggle(root,'Dokumententitel einblenden');
  await checkTiles(172,145);
  await page.evaluate(()=>{window.withOverlay=true; mount('galerie');});
  await checkTiles(172,145);
  await firstOptions.click();
  const smallMenu = page.frameLocator('#kachelmenue').locator('.floating-card-menu');
  await smallMenu.waitFor();
  const smallBox = await smallMenu.boundingBox();
  assert.ok(smallBox.x >= (await root.locator('.gallery').boundingBox()).x && smallBox.width === 210);
  await smallMenu.press('Escape');
  await page.locator('#kachelmenue').waitFor({state:'detached'});
  await pickTileSize('Klein','Groß','large',true);
  await checkTiles(320,218);
  await setTileField('large-height',226);
  await checkTiles(320,226);
  await setTileField('large-width',342);
  await checkSidebar(342,226);
  await pickTileSize('Groß','Mittel','medium',true);
  assert.deepEqual(await positions(root),originalTiles);
  await setTileField('medium-width',240);
  await checkTiles(240,154);
  await setTileField('medium-height',176);
  await checkSidebar(240,176);
  await setTileField('medium-height',0);
  await checkTiles(240,154);
  await setTileField('medium-width',208);
  await checkTiles(208,154);
  assert.deepEqual(await positions(root),originalTiles);
  assert.deepEqual(await savedSize('first'),{width:820,height:540});
  await page.evaluate(()=>{window.withOverlay=false;pluginSettings['gallery-tile-medium-height']=154;});
  console.log('Klein, Mittel, Groß: 6 Live-Maße, Titelzeile, Plus-Kachel, Menü und Neuladen OK');
  await toggle(root,'Dokumentenzeile einblenden');
  await nativeRows.first().waitFor();
  await addCard('Drittes Dokument',false);
  assert.deepEqual(await cardTitles(), ['Zweites Dokument','Erstes Dokument','Drittes Dokument']);
  await button(root,'Drittes Dokument').dragTo(button(root,'Zweites Dokument'), { targetPosition: { x: 30, y: 40 } });
  await page.waitForFunction(() => synced['gallery-card-order-v1-first']?.join(',') === 'rem903,rem902,rem901');
  assert.deepEqual(await cardTitles(), ['Drittes Dokument','Zweites Dokument','Erstes Dokument']);
  assert.ok(await page.evaluate(() => heightAtInsertion > 0));
  assert.equal(await visibleRows.count(),3);
  await toggle(root,'Dokumentenzeile ausblenden');
  await nativeRows.last().waitFor({state:'hidden'});
  await page.waitForFunction(() => folded.first === true);
  await page.evaluate(() => {
    folded.first = false;
    window.reverseMount = true;
    docs.plainNote = {_id:'plainNote',text:['Eigene Notiz'],parent:'first'};
    mount('galerie');
  });
  await button(root,'Drittes Dokument').waitFor();
  await nativeRows.last().waitFor({state:'hidden'});
  assert.deepEqual(await visibleRows.allTextContents(),['Eigene Notiz']);
  assert.equal(await page.evaluate(() => folded.first),false);
  await toggle(root,'Dokumentenzeile einblenden');
  await nativeRows.last().waitFor();
  assert.equal(await visibleRows.count(),4);
  await page.evaluate(() => {
    for (const doc of Object.values(docs)) if (doc.parent === 'first') delete docs[doc._id];
    delete docs.first;
    window.counter = 0;
    window.galleryId = 'a';
    mount('galerie');
  });
  console.log('Erste Kacheln ohne Umschalten, sichtbare Zeile und separate Notizen OK');
  await button(root,'Galerie').waitFor();
  const row=page.locator('#gallery-container > [data-rem-container-id] > [data-node-id]');
  await row.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(() => window.invalidCSS), []);
  assert.ok(await page.evaluate(() => calls.some(([method, args]) =>
    method.endsWith('.broadcast') && args.message.type === 'gallery-row' &&
    args.message.id === 'a' && args.message.showRow === false)));
  await toggle(root,'Dokumentenzeile einblenden');
  await row.waitFor({state:'visible'});
  assert.equal(await row.innerText(),'● Galerie');
  await toggle(root,'Dokumententitel ausblenden');
  await root.locator('.titles-off').waitFor();
  await toggle(root,'Galerie sperren');
  await root.locator('.tile.add').waitFor({state:'detached'});
  assert.equal(await button(root,'Galerie').isDisabled(),true);
  const settingsRoot = page.frameLocator('#galeriemenue');
  async function checkFloatingSettings(empty) {
    await page.waitForFunction(() => {
      const frame = document.querySelector('#galerie');
      return Math.abs(frame.clientHeight - frame.contentDocument.querySelector('.gallery').offsetHeight) <= 1;
    });
    const before = await positions(root);
    const frameBox = await page.locator('#galerie').boundingBox();
    const stable = async () => {
      assert.deepEqual(await positions(root),before);
      assert.deepEqual(await page.locator('#galerie').boundingBox(),frameBox);
    };
    await settings(root).click();
    await button(settingsRoot,'Bilddarstellung').waitFor();
    await page.waitForFunction(()=>document.querySelector('#galeriemenue')?.clientHeight > 160);
    const box = await settingsRoot.locator('.settings-menu').boundingBox();
    const add = await topAdd(root).boundingBox();
    assert.ok(box.y > add.y + add.height && Math.abs(box.x + box.width - add.x - add.width) < 1);
    assert.ok(box.y + box.height > frameBox.y + frameBox.height);
    await stable();
    await screenshot(empty ? 'Leere-Galerie' : 'Einstellungen-Overlay');
    await button(settingsRoot,'Bilddarstellung').click();
    await button(settingsRoot,'Bild einpassen').waitFor();
    await stable();
    await button(settingsRoot,'Bild einpassen').press('Escape');
    await page.locator('#galeriemenue').waitFor({state:'detached'});
    await stable();
    await settings(root).click();
    await button(settingsRoot,'Galerie löschen').click();
    await settingsRoot.getByRole('alertdialog').waitFor();
    await page.waitForFunction(() => {
      const frame = document.querySelector('#galeriemenue');
      const panel = frame?.contentDocument?.querySelector('.delete-panel');
      return panel && Math.abs(frame.clientHeight - panel.offsetHeight) <= 1;
    });
    const text = await settingsRoot.locator('#delete-description p').last().boundingBox();
    const actions = await settingsRoot.locator('.delete-panel .actions').boundingBox();
    assert.ok(actions.y - text.y - text.height <= 20, 'Schwebender Löschdialog enthält unnötigen Abstand');
    await stable();
    await button(settingsRoot,'Abbrechen').click();
    await page.locator('#galeriemenue').waitFor({state:'detached'});
    await stable();
  }
  await page.evaluate(()=>{window.withOverlay=true;});
  await checkFloatingSettings(true);
  await page.evaluate(()=>{window.withOverlay=false;});
  await toggle(root,'Galerie entsperren');
  await root.locator('.tile.add').waitFor();
  await checkHeader(root);
  await button(root,'Galerie').click();
  await root.getByLabel('Galerietitel').fill('  Kursübersicht  ');
  await topAdd(root).click();
  await button(root,'Kursübersicht').waitFor();
  await root.getByLabel('Dokumenttitel').waitFor();
  await button(root,'Abbrechen').click();
  assert.equal(await page.evaluate(()=>docs.a.text[0]),'Galerie');
  const switchGallery = async id => page.evaluate(id=>{
    galleryId = id;
    document.querySelector('#galerie').remove();
    mount('galerie');
  },id);
  await switchGallery('b');
  await button(root,'Galerie').waitFor();
  await row.waitFor({state:'hidden'});
  assert.equal(await root.locator('.titles-off').count(),0);
  await button(root,'Galerie').click();
  await root.getByLabel('Galerietitel').fill('Zweite Galerie');
  await root.getByLabel('Galerietitel').press('Enter');
  await button(root,'Zweite Galerie').waitFor();
  await switchGallery('a');
  await button(root,'Kursübersicht').waitFor();
  await row.waitFor({state:'visible'});
  await root.locator('.titles-off').waitFor();
  await toggle(root,'Dokumentenzeile ausblenden');
  await row.waitFor({state:'hidden'});
  await toggle(root,'Dokumentenzeile einblenden');
  await row.waitFor({state:'visible'});
  await toggle(root,'Dokumentenzeile ausblenden');
  await row.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(() => window.invalidCSS), []);
  await toggle(root,'Dokumententitel einblenden');
  await button(root, 'Neues Dokument').click();
  await root.getByLabel('Dokumenttitel').waitFor();
  await button(root, 'Abbrechen').click();
  await topAdd(root).click();
  assert.equal(await root.locator('form').count(),1);
  await page.waitForFunction(() => {
    const doc = document.querySelector('#galerie')?.contentDocument;
    return doc?.activeElement?.getAttribute('aria-label') === 'Dokumenttitel';
  });
  await screenshot('Formular');
  await root.locator('input[type=file]').setInputFiles(file);
  await root.locator('.picker img').waitFor();
  await root.getByLabel('Dokumenttitel').fill('Testkarte');
  assert.equal(await root.getByRole('checkbox').count(), 0);
  await button(root, 'Erstellen').click();
  await button(root, 'Testkarte').waitFor();
  assert.deepEqual(
    await page.evaluate(() => [docs.newdoc.parent, docs.newdoc.isDocument, docs.newdoc.text[0]]),
    ['a', true, 'Testkarte'],
  );
  await button(root, 'Testkarte').locator('img').waitFor();
  await page.evaluate(()=>{window.withOverlay=true;});
  await settings(root).click();
  await button(settingsRoot,'Galerie ausblenden').click();
  await root.locator('.grid').waitFor({state:'detached'});
  assert.ok(await page.evaluate(()=>synced['gallery-display-v1-a'].tilesHidden));
  await switchGallery('b');
  await root.locator('.grid').waitFor();
  await switchGallery('a');
  await button(root,'Galerie einblenden').waitFor();
  assert.equal(await root.locator('.tile').count(),0);
  await settings(root).click();
  await button(settingsRoot,'Galerie sperren').click();
  await button(root.locator('header'),'Galerie entsperren').click();
  await page.waitForFunction(()=>synced['gallery-display-v1-a'].locked === false);
  await button(root.locator('header'),'Galerie einblenden').click();
  await button(root, 'Testkarte').locator('img').waitFor();
  await root.locator('.tile.add').waitFor();
  assert.equal(await root.locator('.gallery-status[data-active]').count(),0);
  await page.evaluate(()=>{window.withOverlay=false;});
  const beforeHiding = await photoBox(root);
  await toggle(root, 'Dokumententitel ausblenden');
  await root.locator('.titles-off').waitFor();
  assert.deepEqual(await photoBox(root),beforeHiding);
  assert.equal(await root.locator('.caption').count(),0);
  await page.setViewportSize({width:490, height:440});
  await page.waitForFunction(() => {
    const frame = document.querySelector('#galerie');
    const gallery = frame.contentDocument.querySelector('.gallery');
    return gallery.clientWidth < 500 && Math.abs(frame.clientHeight - gallery.offsetHeight) <= 1;
  });
  await page.evaluate(()=>{window.withOverlay=true;});
  await checkFloatingSettings(false);
  const hoverFrame = page.locator('#bildvorschau');
  const zoom = page.frameLocator('#bildvorschau').locator('.hover-image');
  const photo = button(root,'Testkarte').locator('.photo');
  await page.setViewportSize({width:1060,height:560});
  await page.waitForFunction(()=>document.querySelector('#galerie').clientWidth > 1000);
  const hoverBounds = await positions(root);
  await photo.hover();
  await zoom.locator('img').waitFor({timeout:4500});
  await page.waitForFunction(()=>document.querySelector('#bildvorschau')?.clientWidth > 300);
  const zoomBox = await zoom.boundingBox();
  const photoBounds = await photo.boundingBox();
  assert.ok(zoomBox.x > photoBounds.x + photoBounds.width && zoomBox.width > photoBounds.width);
  assert.ok(zoomBox.width <= 600 && zoomBox.height <= 400);
  assert.equal(await zoom.locator('img').evaluate(img=>getComputedStyle(img).objectFit),'contain');
  assert.deepEqual(await positions(root),hoverBounds);
  await button(root,'Optionen für Testkarte').hover();
  await hoverFrame.waitFor({state:'detached'});
  await settings(root).click();
  await button(settingsRoot,hoverOff).click();
  await page.locator('#galeriemenue').waitFor({state:'detached'});
  await page.waitForFunction(()=>window.synced['gallery-display-v1-a']?.hoverPreview === false);
  await photo.hover();
  await page.waitForTimeout(650);
  assert.equal(await hoverFrame.count(),0);
  await settings(root).click();
  await button(settingsRoot,hoverOn).click();
  await page.locator('#galeriemenue').waitFor({state:'detached'});
  await page.waitForFunction(()=>window.synced['gallery-display-v1-a']?.hoverPreview === true);
  await page.setViewportSize({width:490, height:440});
  await page.waitForFunction(() => {
    const frame = document.querySelector('#galerie');
    return frame.clientWidth < 500 && Math.abs(frame.clientHeight - frame.contentDocument.querySelector('.gallery').offsetHeight) <= 1;
  });
  await photo.hover();
  await zoom.locator('img').waitFor();
  await page.waitForFunction(()=>document.querySelector('#bildvorschau')?.clientHeight > 120);
  const narrowZoom = await zoom.boundingBox();
  assert.ok(narrowZoom.y >= 0 && narrowZoom.y + narrowZoom.height <= 440 && narrowZoom.x + narrowZoom.width <= 490);
  await page.mouse.move(2,2);
  await hoverFrame.waitFor({state:'detached'});
  console.log('RemNote-Hover: schwebendes Bild, kleine Fenster, Drei-Punkte-Button und Umschalten OK');
  console.log('Einstellungen, Bilddarstellung und Löschdialog ohne Verschiebung in leerer und einzeiliger Galerie');
  const floatTrigger = button(root,'Optionen für Testkarte');
  const floatRoot = page.frameLocator('#kachelmenue');
  const inFrame = await positions(root);
  const originalWidget = await page.locator('#galerie').boundingBox();
  await settings(root).click();
  await (await sizeEditor(settingsRoot,[600,400])).save(360,320);
  await page.waitForFunction(()=>synced['gallery-display-v1-a']?.hoverSize?.width === 360);
  await floatTrigger.click();
  await (await sizeEditor(floatRoot,[360,320])).save(300,215);
  await page.waitForFunction(()=>synced['gallery-display-v1-a']?.hoverOverrides?.newdoc?.height === 215);
  await photo.hover();
  await zoom.waitFor();
  assert.equal((await zoom.boundingBox()).height,215);
  await floatTrigger.click();
  const nativeForm = await sizeEditor(floatRoot,[300,215]);
  await button(nativeForm.form,'Galeriegröße übernehmen').click();
  await page.waitForFunction(()=>!synced['gallery-display-v1-a'].hoverOverrides.newdoc);
  await settings(root).click();
  const globalForm = await sizeEditor(settingsRoot,[360,320]);
  await button(globalForm.form,'Standard · 600 × 400').click();
  await page.waitForFunction(()=>synced['gallery-display-v1-a']?.hoverSize?.height === 400);
  assert.deepEqual(await positions(root),inFrame);
  console.log('Schwebende Größenmenüs in RemNote mit Pixelwerten und Rücksetzen OK');
  await floatTrigger.click();
  await button(floatRoot,'Bilddarstellung').waitFor();
  await page.waitForFunction(()=>document.querySelector('#kachelmenue')?.getBoundingClientRect().height>90);
  const floatingRect = await page.locator('#kachelmenue').boundingBox();
  const triggerRect = await floatTrigger.boundingBox();
  assert.ok(floatingRect.y > triggerRect.y + triggerRect.height);
  assert.ok(floatingRect.y + floatingRect.height + 18 > originalWidget.y + originalWidget.height);
  assert.ok(await floatRoot.locator('.menu').evaluate(el=>el.clientHeight===el.scrollHeight && el.clientHeight<=innerHeight));
  assert.deepEqual(await positions(root),inFrame);
  assert.deepEqual(await page.locator('#galerie').boundingBox(),originalWidget);
  await screenshot('RemNote-Overlay');
  await displayOptions(floatRoot,'Bild ausfüllen');
  await button(floatRoot,'Bild dehnen').click();
  await page.locator('#kachelmenue').waitFor({state:'detached'});
  await button(root,'Testkarte').locator('img[style*="fill"]').waitFor();
  assert.deepEqual(await positions(root),inFrame);
  await floatTrigger.click();
  await button(floatRoot,'Umbenennen').click();
  await page.locator('#kachelmenue').waitFor({state:'detached'});
  assert.equal(await root.getByLabel('Dokumenttitel').inputValue(),'Testkarte');
  await button(root,'Abbrechen').click();
  await floatTrigger.click();
  await button(floatRoot,'Umbenennen').waitFor();
  await button(floatRoot,'Umbenennen').press('Escape');
  await page.locator('#kachelmenue').waitFor({state:'detached'});
  await askDocumentDelete(root,'Testkarte',floatRoot);
  await button(root,'Abbrechen').click();
  assert.deepEqual(await positions(root),inFrame);
  assert.equal(await page.evaluate(()=>docs.newdoc.text[0]),'Testkarte');
  // Compare the same column in two real widget frames, including a resize
  // while the floating menu is open. The first column can be narrower than
  // the registered frame, so check the right edge as well as the width.
  await page.setViewportSize({width:1126,height:540});
  await page.evaluate(() => {
    for (let n=1; n<=5; n++) {
      const id = 'menuTest'+n;
      docs[id] = {...docs.newdoc,_id:id,text:['Breitentest '+n],order:n};
      docs[id+'Img'] = {...docs.rem2,_id:id+'Img',parent:id};
    }
    mount('galerie');
  });
  const topTrigger = button(root,'Optionen für Testkarte');
  const bottomTrigger = button(root,'Optionen für Breitentest 5');
  await bottomTrigger.waitFor();
  const widths = new Map();
  for (const width of [1126,1196,1100]) {
    await page.setViewportSize({width,height:540});
    await topTrigger.click();
    const upper = await root.locator('.options .menu').boundingBox();
    widths.set(width,upper.width);
    assert.ok(upper.width <= 210);
    await page.keyboard.press('Escape');
    await root.locator('.options .menu').waitFor({state:'detached'});
  }
  assert.equal(new Set(widths.values()).size,1);
  await bottomTrigger.click();
  await button(floatRoot,'Umbenennen').waitFor();
  for (const width of [1100,1196,1126]) {
    await page.setViewportSize({width,height:540});
    await page.waitForFunction(expected => {
      const frame = document.querySelector('#kachelmenue');
      const menu = frame.contentDocument.querySelector('.menu').getBoundingClientRect();
      const gallery = document.querySelector('#galerie');
      const anchor = gallery.contentDocument.querySelector('.tile.active .more').getBoundingClientRect();
      return Math.abs(menu.width - expected) < 0.1 &&
        Math.abs(frame.getBoundingClientRect().left + menu.right -
          gallery.getBoundingClientRect().left - anchor.right) < 1;
    },widths.get(width));
    const lower = await floatRoot.locator('.menu').boundingBox();
    assert.ok(Math.abs(lower.width-widths.get(width))<0.1);
    console.log('Menübreite bei '+width+' px: oben '+widths.get(width)+' px, unten '+lower.width+' px');
  }
  await button(floatRoot,'Umbenennen').press('Escape');
  await page.locator('#kachelmenue').waitFor({state:'detached'});
  await page.evaluate(()=>{
    window.withOverlay=false;
    for (const id of Object.keys(docs)) if (id.startsWith('menuTest')) delete docs[id];
    mount('galerie');
  });
  await page.setViewportSize({width:640,height:400});
  await button(root,'Testkarte').waitFor();
  console.log('RemNote: Menü über dem Galerierand ohne Scrollen, Umbenennen und Escape OK');
  await button(root,'Testkarte').click();
  await page.waitForFunction(()=>window.opened==='newdoc');
  await page.evaluate(()=>{window.opened=null;});
  await toggle(root,'Dokumententitel einblenden');
  await root.locator('.caption').waitFor();
  console.log('RemNote: getrennte Ansichten, Zeile und Bildmaße OK');
  assert.deepEqual(await page.evaluate(() => [
    docs.rem2.parent, docs.rem2.text.length, docs.rem2.text[0].i, docs.rem2.text[0].url.startsWith('data:image/'),
    !!docs.rem2.code, window.counter, JSON.stringify(storage).includes('data:image/'),
    calls.some(([method, args]) => method.endsWith('setText') && args.text[0] === 'Titelbild')
  ]), ['newdoc', 1, 'i', true, false, 2, false, false]);
  await button(root, 'Optionen für Testkarte').click();
  assert.equal(await root.getByText(/im dokument (auf|ein)klappen/i).count(), 0);
  await displayOptions(root,'Bild dehnen');
  await button(root, 'Bild einpassen').click();
  await page.waitForFunction(() => storage['gallery-view-v2-newdoc'].mode === 'contain');
  await button(root, 'Optionen für Testkarte').click();
  await button(root, 'Umbenennen').click();
  await root.getByLabel('Dokumenttitel').fill('Notizen');
  await button(root, 'Speichern').click();
  await button(root, 'Notizen').click();
  await page.waitForFunction(() => window.opened === 'newdoc');
  await page.evaluate(() => {
    document.querySelector('#galerie').remove();
    mount('galerie');
  });
  await button(root, 'Notizen').locator('img').waitFor();
  assert.equal(
    await button(root, 'Notizen')
      .locator('img')
      .evaluate((i) => i.style.objectFit),
    'contain',
  );
  const reload = async () => {
    await page.evaluate(() => { document.querySelector('#galerie').remove(); mount('galerie'); });
    await button(root, 'Notizen').waitFor();
  };
  const original = await button(root, 'Notizen').locator('img').getAttribute('src');
  const alternative = 'data:image/png;base64,' + file.buffer.toString('base64');
  await page.evaluate((src) => {
    docs.rem2.text = [{ i: 'i', url: src }];
    document.querySelector('#galerie').contentWindow.postMessage({
      isIntendedForRemNoteAPIPlugin: true, eventId: 'rem.changed', listenerKey: 'rem2', args: { remId: 'rem2' }
    }, '*');
  }, alternative);
  await root.locator('.photo img[src^="data:image/png"]').waitFor();
  assert.equal(await button(root, 'Notizen').locator('img').getAttribute('src'), alternative);
  const changePicture = async (name) => {
    await button(root, 'Optionen für ' + name).click();
    const chooser = page.waitForEvent('filechooser');
    await button(root, 'Titelbild ändern').click();
    await (await chooser).setFiles(file);
    await root.locator('.picker img[src^="data:image/webp"]').waitFor();
    await button(root, 'Speichern').click();
    await button(root, name).locator('img[src^="data:image/webp"]').waitFor();
  };
  await changePicture('Notizen');
  assert.deepEqual(await page.evaluate(() => [counter, docs.rem2.parent, docs.rem2.text[0].url]), [2, 'newdoc', original]);
  const picture = button(root, 'Notizen').locator('.photo');
  const replaceImage = async (src) => {
    await page.evaluate((src) => {
      delete docs.rem2;
      if (src) docs.replacement = {
        _id: 'replacement', parent: 'newdoc',
        text: [{ i: 'i', url: src, width: 31, height: 900, percent: 5, imgId: 'new-image' }]
      };
      else delete docs.replacement;
      document.querySelector('#galerie').contentWindow.postMessage({
        isIntendedForRemNoteAPIPlugin: true, eventId: 'rem.changed',
        listenerKey: 'newdoc', args: { remId: 'newdoc' }
      }, '*');
    }, src);
  };
  await page.route('https://gallery.invalid/**', async route => {
    const name = route.request().url().split('/').pop();
    const [w, h] = name === 'tall.png' ? [160, 1200] : name === 'tiny.png' ? [4, 3] : [1600, 220];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect width="100%" height="100%" fill="#259581"/><circle cx="50%" cy="50%" r="' + (Math.min(w, h) * 0.20) + '" fill="#f3b35b"/></svg>';
    await route.fulfill({ contentType: 'image/svg+xml', body: svg });
  });
  const checkFrame = async (locator, fit) => {
    await locator.evaluate(img => img.decode());
    const geometry = await locator.evaluate(img => {
      const box = img.closest('.photo,[data-embed]').getBoundingClientRect();
      const bounds = img.getBoundingClientRect();
      const css = getComputedStyle(img);
      return [Math.max(...['left', 'right', 'bottom', 'top'].map(k => Math.abs(bounds[k] - box[k]))) < 1,
      css.objectFit, css.objectPosition, box.width > 200, box.height >= 112];
    });
    assert.deepEqual(geometry, [true, fit, '50% 50%', true, true]);
  };
  for (const [fileName, viewport] of [['tall.png', 620], ['wide.png', 990], ['tiny.png', 370], ['resolved.png', 660]]) {
    await page.setViewportSize({ width: viewport, height: 500 });
    await replaceImage(null);
    await picture.locator('svg').waitFor();
    await replaceImage(fileName === 'resolved.png' ? '%LOCAL_FILE%resolved' : 'https://gallery.invalid/' + fileName);
    const img = picture.locator('img[src$="' + fileName + '"]');
    await img.waitFor();
    await checkFrame(img, 'contain');
    await button(root, 'Optionen für Notizen').click();
    await displayOptions(root,'Bild einpassen');
    await button(root, 'Bild dehnen').click();
    await picture.locator('img[style*="fill"]').waitFor();
    await checkFrame(img,'fill');
    assert.equal(await page.evaluate(()=>docs.replacement.text[0].width),31);
    await button(root,'Optionen für Notizen').click();
    await displayOptions(root,'Bild dehnen');
    await button(root, 'Bild ausfüllen').click();
    await picture.locator('img[style*="cover"]').waitFor();
    await checkFrame(img, 'cover');
    await screenshot('Wechsel-' + fileName.replace('.png', ''));
    await button(root, 'Optionen für Notizen').click();
    await displayOptions(root,'Bild ausfüllen');
    await button(root, 'Bild einpassen').click();
    await picture.locator('img[style*="contain"]').waitFor();
  }
  await page.addStyleTag({content:customImageCSS});
  await page.evaluate(src => { window.testImage = src }, alternative);
  await replaceImage('%LOCAL_FILE%internal');
  const embed = page.locator('[data-embed] img');
  const verifyNative = async (fit = 'contain') => {
    const frame = await picture.boundingBox();
    await page.waitForFunction(({ width, height, x, y }) => {
      const rect = document.querySelector('[data-embed]')?.getBoundingClientRect();
      return rect && Math.abs(rect.width - width) < 1 && Math.abs(rect.height - height) < 1 &&
        Math.abs(rect.left - x) < 1 && Math.abs(rect.top - y) < 1;
    }, frame);
    await checkFrame(embed, fit);
  };
  await verifyNative();
  const nativeLayers = page.locator('[data-embed] .rn-bildergalerie-preview, [data-embed] .rn-bildergalerie-preview :has(img), [data-embed] .rn-bildergalerie-preview img');
  const checkNativeCorners = async expected => {
    for (const layer of await nativeLayers.all()) assert.deepEqual(await corners(layer), expected);
  };
  await checkNativeCorners(['9px','9px','0px','0px']);
  const nativeCutout = async (visible) => page.waitForFunction(value => {
    const preview = document.querySelector('[data-embed] .rn-bildergalerie-preview');
    return preview && (getComputedStyle(preview).clipPath !== 'none') === value;
  }, visible);
  await page.mouse.move(2, 2);
  await nativeCutout(false);
  await page.evaluate(()=>{window.withOverlay=true;});
  await settings(root).click();
  await (await sizeEditor(settingsRoot,[600,400])).save(300,420);
  await page.waitForFunction(()=>synced['gallery-display-v1-a']?.hoverSize?.height === 420);
  await picture.hover();
  await nativeCutout(true);
  await zoom.locator('.gallery-native').waitFor();
  await page.locator('[data-zoom] .rn-bildergalerie-contain img').waitFor();
  const portraitZoom = await zoom.boundingBox();
  assert.equal(portraitZoom.width,300);
  assert.equal(portraitZoom.height,420);
  await page.mouse.move(2, 2);
  await hoverFrame.waitFor({state:'detached'});
  await settings(root).click();
  const portraitForm = await sizeEditor(settingsRoot,[300,420]);
  await button(portraitForm.form,'Standard · 600 × 400').click();
  await page.waitForFunction(()=>synced['gallery-display-v1-a']?.hoverSize?.height === 400);
  await page.evaluate(()=>{window.withOverlay=false;});
  console.log('Vergrößerte Vorschau für intern gespeicherte RemNote-Bilder OK');
  await nativeCutout(false);
  console.log('Native Vorschau: Aussparung nur mit sichtbarem Menübutton OK');
  await toggle(root,'Dokumententitel ausblenden');
  await page.locator('[data-embed] .rn-bildergalerie-rounded').waitFor();
  await verifyNative();
  await checkNativeCorners(['9px','9px','9px','9px']);
  await toggle(root,'Dokumententitel einblenden');
  await page.locator('[data-embed] .rn-bildergalerie-rounded').waitFor({state:'detached'});
  await verifyNative();
  await checkNativeCorners(['9px','9px','0px','0px']);
  console.log('Kachel-Ecken bei sichtbaren und ausgeblendeten Dokumententiteln für normale und native Bilder OK');
  await page.setViewportSize({ width: 406, height: 480 });
  // The cover keeps its size even as the add tile wraps. Wait for the
  // host to apply the extra row before measuring the menu's effect.
  await page.waitForFunction(() => {
    const frame = document.querySelector('#galerie');
    const gallery = frame.contentDocument.querySelector('.gallery');
    return frame.clientWidth <= 406 && Math.abs(frame.clientHeight - gallery.offsetHeight) <= 1;
  });
  await verifyNative();
  const widgetFrame = page.locator('#galerie');
  const stableHeight = (await widgetFrame.boundingBox()).height;
  const nativeLayout = await positions(root);
  await button(root, 'Optionen für Notizen').click();
  await root.locator('.options .menu').waitFor();
  assert.deepEqual(await positions(root),nativeLayout);
  assert.equal((await widgetFrame.boundingBox()).height,stableHeight);
  await displayOptions(root,'Bild einpassen');
  await button(root,'Bild dehnen').click();
  await page.locator('.rn-bildergalerie-fill img').waitFor();
  await verifyNative('fill');
  await button(root,'Optionen für Notizen').click();
  await displayOptions(root,'Bild dehnen');
  await button(root, 'Bild ausfüllen').click();
  await page.waitForFunction(() => storage['gallery-view-v2-newdoc'].mode === 'cover');
  await page.waitForFunction(() => document.querySelector('[data-embed] img') &&
    getComputedStyle(document.querySelector('[data-embed] img')).objectFit === 'cover');
  await verifyNative('cover');
  await replaceImage(alternative);
  await picture.locator('img').waitFor();
  await embed.waitFor({ state: 'detached' });
  console.log('Bildwechsel und Kachelgrenzen OK');
  await page.evaluate(({ original, alternative }) => {
    window.storage = { 'cover-v1-old': { src: original, fit: true } };
    docs.old = { _id: 'old', parent: 'a', text: ['Bisher lokal'], isDocument: true };
    docs.note = { _id: 'note', parent: 'old', text: ['Titelbild'] };
    docs.subnote = { _id: 'subnote', parent: 'note', text: ['Eigene Notiz'] };
    docs.direct = { _id: 'direct', parent: 'a', text: ['Direkt'], isDocument: true };
    docs.photo = { _id: 'photo', parent: 'direct', text: ['Kontext', { i: 'i', url: alternative }] };
    docs.older = { _id: 'older', parent: 'a', text: ['Altbestand'], isDocument: true };
    docs.group = { _id: 'group', parent: 'older', text: ['Titelbild'], code: 'galeriebild' };
    docs.previous = { _id: 'previous', parent: 'group', text: [{ i: 'i', url: alternative }] };
  }, { original, alternative });
  await reload();
  assert.equal(await button(root, 'Altbestand').locator('img').getAttribute('src'), alternative);
  await changePicture('Altbestand');
  assert.deepEqual(await page.evaluate(() => [
    docs.previous.text[0].url, docs.group.text[0],
    Object.values(docs).filter(d => d.parent === 'older' && d.text[0]?.i === 'i').length
  ]), [alternative, 'Titelbild', 1]);
  assert.equal(await button(root, 'Notizen').locator('img').getAttribute('src'), alternative);
  assert.equal(await button(root, 'Direkt').locator('img').getAttribute('src'), alternative);
  await button(root, 'Optionen für Direkt').click();
  await displayOptions(root,'Bild ausfüllen');
  await button(root, 'Bild dehnen').click();
  await button(root, 'Direkt').locator('img[style*="fill"]').waitFor();
  await button(root, 'Notizen').locator('img[style*="cover"]').waitFor();
  assert.equal(await page.evaluate(() => docs.photo.text[0]), 'Kontext');
  await changePicture('Direkt');
  assert.deepEqual(await page.evaluate(() => [
    docs.photo.text[0], Object.values(docs).filter(d => d.parent === 'direct' && d.text[0]?.i === 'i').length
  ]), ['Kontext', 1]);
  await button(root, 'Optionen für Bisher lokal').click();
  await displayOptions(root,'Bild einpassen');
  await button(root,'Bild dehnen').click();
  await button(root,'Bisher lokal').locator('img[style*="fill"]').waitFor();
  await changePicture('Bisher lokal');
  await page.waitForFunction(() => storage['gallery-view-v2-old']?.migrated);
  assert.equal(await page.evaluate(() => storage['cover-v1-old'].src), original);
  assert.equal(await page.evaluate(() => docs.subnote.text[0]), 'Eigene Notiz');
  assert.equal(await page.evaluate(() => Object.values(docs).filter(d => d.parent === 'old' && d.text[0]?.i === 'i').length), 1);
  await page.evaluate(() => { window.storage = {}; });
  await reload();
  assert.equal(await button(root, 'Bisher lokal').locator('img').getAttribute('src'), original);
  await button(root, 'Optionen für Bisher lokal').click();
  await button(root,'Umbenennen').click();
  await button(root, 'Titelbild entfernen').click();
  await button(root,'Speichern').click();
  await page.waitForFunction(() => storage['gallery-view-v2-old']?.migrated);
  await reload();
  assert.equal(await button(root, 'Bisher lokal').locator('img').count(), 0);
  await page.evaluate(() => { window.rejectImage = true; });
  await button(root, 'Neues Dokument').click();
  await root.locator('input[type=file]').setInputFiles(file);
  await root.locator('.picker img').waitFor();
  await root.getByLabel('Dokumenttitel').fill('Testfehler');
  await button(root, 'Erstellen').click();
  await root.getByRole('alert').filter({ hasText: 'liegt lokal' }).waitFor();
  await page.evaluate(() => { window.rejectImage = false; });
  await changePicture('Testfehler');
  await page.waitForFunction(() => Object.keys(storage).some(k => k.startsWith('gallery-view-v2-rem') && storage[k].migrated));
  await page.evaluate(() => { window.storage = {}; });
  await reload();
  await button(root, 'Testfehler').locator('img').waitFor();
  assert.equal(await page.evaluate(() => calls.some(([m,a]) =>
    /\.(expand|collapse|isCollapsed|setIsCollapsed)$/.test(m) && !['first','a','b'].includes(a.remId))), false);
  assert.equal(await page.evaluate(() => calls.some(([m, a]) => m.endsWith('addPowerup') && a.powerupCode === 'galeriebild')), false);
  const snapshot = await page.evaluate(()=>JSON.stringify(docs));
  await page.evaluate(()=>{window.withOverlay=true;});
  await settings(root).click();
  await button(settingsRoot,'Bilddarstellung').click();
  await button(settingsRoot,'Bild dehnen').click();
  await page.locator('#galeriemenue').waitFor({state:'detached'});
  await page.evaluate(()=>{window.withOverlay=false;});
  await root.locator('.photo img[style*="fill"]').first().waitFor();
  await reload();
  assert.equal(await root.locator('.photo img:not([style*="fill"])').count(),0);
  await button(root,'Optionen für Notizen').click();
  await displayOptions(root,'Bild dehnen');
  await button(root,'Bild einpassen').click();
  await button(root,'Notizen').locator('img[style*="contain"]').waitFor();
  await button(root,'Direkt').locator('img[style*="fill"]').waitFor();
  await galleryMode(root,'Bild ausfüllen',null);
  await button(root,'Notizen').locator('img[style*="cover"]').waitFor();
  await galleryMode(root,'Bild einpassen','Bild ausfüllen');
  await reload();
  assert.equal(await root.locator('.photo img:not([style*="contain"])').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify(docs)),snapshot);
  await page.evaluate(()=>{
    docs.target = {...docs.newdoc, _id:'target', text:['Löschtest'], parent:'a'};
    docs.nested = {...docs.rem2, _id:'nested', text:docs.replacement.text, parent:'target'};
  });
  await reload();
  await button(root,'Löschtest').locator('img[style*="contain"]').waitFor();
  const removed = () => page.evaluate(() => calls.filter(([m]) => m.endsWith('.remove')).map(([,a]) => a.remId));
  await askDocumentDelete(root,'Löschtest');
  await page.evaluate(()=>{docs.target.parent='b';});
  await button(root,'Löschen').click();
  await root.getByRole('alert').filter({hasText:'verschoben'}).waitFor();
  assert.deepEqual(await removed(),[]);
  await page.evaluate(()=>{docs.target.parent='a';window.grantedScopes=window.grantedScopes.filter(s=>s.powerupCode!=='bildergalerie-dokument');});
  await askDocumentDelete(root,'Löschtest');
  await button(root,'Löschen').click();
  await root.getByRole('alert').filter({hasText:'Löschberechtigung'}).waitFor();
  assert.ok(await page.evaluate(()=>docs.target && !docs.target.code && !!docs.nested));
  await page.evaluate(scopes=>{window.grantedScopes=scopes;},requiredScopes);
  await askDocumentDelete(root,'Löschtest');
  await button(root,'Löschen').click();
  await button(root,'Löschtest').waitFor({state:'detached'});
  assert.deepEqual(await removed(),['target','target']);
  assert.equal(await page.evaluate(()=>JSON.stringify(docs)),snapshot);
  await page.evaluate(()=>{window.calls=[];});
  console.log('Alle Bildmodi, einzelne Ausnahmen, neue Kacheln und gezieltes Löschen OK');
  await askDelete(root);
  await button(root,'Abbrechen').click();
  assert.deepEqual(await removed(), []);
  await askDelete(root);
  await page.evaluate(() => { docs.extraDoc = { _id:'extraDoc', parent:'a', text:['Später'], isDocument:true }; });
  await button(root,'Löschen').click();
  await root.getByRole('alert').filter({ hasText:'hat sich geändert' }).waitFor();
  assert.deepEqual(await removed(), []);
  await button(root,'Später').waitFor();
  // Simulate RemNote still using the previous version's manifest.
  await page.evaluate(() => { window.grantedScopes = [{ type:'All', level:'ReadCreateModify' }]; });
  await askDelete(root);
  await button(root,'Löschen').click();
  await root.getByRole('alert').filter({ hasText:'Löschberechtigung' }).waitFor();
  assert.deepEqual(await removed(), ['a']);
  assert.ok(await page.evaluate(() => docs.a && docs.newdoc && docs.extraDoc && !!docs.subnote));
  await page.evaluate(scopes => { window.grantedScopes = scopes; },requiredScopes);
  await askDelete(root);
  await button(root,'Löschen').click();
  await page.locator('#gallery-container').waitFor({state:'detached'});
  assert.deepEqual(await removed(), ['a','a']);
  assert.deepEqual(await page.evaluate(() => [!!docs.a, !!docs.newdoc, !!docs.extraDoc, !!docs.subnote, docs.b.text[0]]),
    [false, false, false, false, 'Schule']);
  console.log('Löschen ohne Berechtigung verweigert, nach erneuter Bestätigung mit Powerup-Recht erfolgreich. Zweite Galerie erhalten.');
  assert.deepEqual(await page.evaluate(() => window.invalidCSS), []);
  assert.deepEqual(errors, []);
  console.log('Plugin mit simuliertem RemNote-Host OK, CSS ausschließlich vom Index');
} catch (e) {
  for (const p of browser.contexts().flatMap((c) => c.pages()))
    console.error(await p.evaluate(() => window.calls?.slice(-10).map(([m]) => m)).catch(() => p.url()));
  throw e;
} finally {
  await browser.close();
  server.kill();
}
