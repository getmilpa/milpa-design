/** Las demostraciones anteriores también consumen las nuevas capas. */
import assert from 'node:assert/strict';
import { join } from 'node:path';

export async function auditLegacy(browser, root) {
  const origin = 'http://milpa.test';
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  const el = selector => page.locator(selector);
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      // Los proofs históricos piden fuentes a Google. Usar la reserva local.
      if (url.origin !== origin) return route.abort();
      return route.fulfill({ path: join(root, url.pathname) });
    });
    await page.goto(origin + '/proof/docs.html');
    const trigger = el('#vs-trigger');
    const menu = el('#vs-menu');
    for (const width of [1440, 881, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 835 });
      await trigger.press('ArrowDown');
      assert.equal(await el('#vs-menu [role=menuitem]:first-child:focus').count(), 1);
      assert.ok(await menu.evaluate(node => {
        const { left, right } = node.getBoundingClientRect();
        return left >= 0 && right <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
      }), 'Versión fuera de la pantalla a ' + width + 'px');
      await page.keyboard.press('ArrowUp');
      assert.equal(await el('#vs-menu [role=menuitem]:last-child:focus').count(), 1);
      await page.keyboard.press('Escape');
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      assert.equal(await el('#vs-trigger:focus').count(), 1);
    }
    await trigger.press('Enter');
    await page.keyboard.press('Tab');
    await menu.waitFor({ state: 'hidden' });
    await el('#search-trigger').click();
    const input = el('#docs-search-input');
    await input.press('ArrowDown');
    assert.equal(await input.getAttribute('aria-activedescendant'), 'search-opt-2');
    await input.fill('sinresultados');
    assert.ok(await el('#search-empty').isVisible());
    assert.equal(await input.getAttribute('aria-activedescendant'), null);
    await input.clear();
    await input.press('ArrowDown');
    await input.press('Enter');
    await page.waitForURL(url => url.hash === '#api-contract-validate');
    await el('#search-dialog').waitFor({ state: 'hidden' });

    await page.goto(origin + '/proof/almacigo.html');
    const note = el('[data-id=correo] .mui-plot__note');
    await el('[data-id=correo]').click();
    assert.ok(await note.isVisible());
    await el('[data-id=cola]').click();
    await el('[data-id=correo]').click();
    assert.ok(await note.isHidden());
    assert.equal(await el('[role=log] #gate-audit').count(), 1);
    assert.deepEqual(errors, []);
    console.log('Documentación · versiones, menú, búsqueda y almácigo · PASS');
  } finally {
    await page.close();
  }
}
