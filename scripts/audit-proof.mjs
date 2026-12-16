/** Matriz opcional de anchos, estados y accesibilidad calculada en el navegador. */
import assert from 'node:assert/strict';

export async function auditProof(page, recipes, screens, axePath) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.waitForSelector('[data-recipe]', { state: 'attached' });
  await page.waitForSelector('#contract-list a', { state: 'attached' });
  await page.addScriptTag({ path: axePath });
  let checks = 0;
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const recipe of recipes) {
      await page.evaluate(id => document.querySelector('[data-recipe="' + id + '"]').click(), recipe.id);
      await page.evaluate(() => document.fonts.ready);
      for (const name of [...screens, 'theme', 'create', 'preview']) {
        const dialog = !screens.includes(name);
        await page.evaluate(({ dialog, name }) => {
          if (dialog) document.getElementById(name).showModal();
          else location.hash = name;
        }, { dialog, name });
        await page.locator('#' + name).waitFor({ state: 'visible' });
        const violations = await page.evaluate(async () => {
          // El marco aislado del catálogo rechaza scripts. auditExamples
          // verifica por separado las cuatro variantes de cada ejemplo.
          const results = await window.axe.run(document, { iframes: false, resultTypes: ['violations'] });
          return results.violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])]);
        });
        assert.deepEqual(violations, [], [recipe.id, width, name, JSON.stringify(violations)].join(' '));
        if (dialog) await page.evaluate(id => document.getElementById(id).close(), name);
        checks++;
      }
    }
  }
  console.log('axe-core · ' + checks + ' vistas y diálogos sin infracciones detectadas');

  let layouts = 0;
  for (const width of [320, 360, 390, 490, 580, 680, 767, 768, 820, 960, 961, 1024, 1152, 1280, 1440]) {
    await page.setViewportSize({ width, height: 860 });
    const report = await page.evaluate(() => {
      const problems = [];
      let count = 0;
      const screens = document.querySelectorAll('[data-screen]');
      const inspect = (name, skin, root) => {
        count++;
        for (const el of [document.documentElement, ...root.querySelectorAll('*')]) {
          if (!el.clientWidth || el.scrollWidth - el.clientWidth <= 2) continue;
          if (el.matches('svg, .mui-sr-only, select, input, .mui-sidebar__item-label')) continue;
          const style = getComputedStyle(el);
          if (style.clipPath !== 'none' || ['scroll', 'auto'].includes(style.overflowX)) continue;
          problems.push([name, skin, el.id || el.className || el.tagName, el.scrollWidth - el.clientWidth]);
        }
      };
      function checkLiveMessages(skin) {
        const note = document.getElementById('order-status');
        const error = document.getElementById('sync-error');
        const agent = document.getElementById('agent-update');
        const next = document.getElementById('rhythm');
        const before = { text: note.textContent, action: agent.offsetTop, next: next.offsetTop };
        note.textContent = 'Primera sesión · Dobles';
        const short = agent.offsetTop;
        note.textContent = 'Agente · Nado libre pasó al primer lugar. Puedes seguir escribiendo.';
        const long = agent.offsetTop;
        note.textContent = before.text;
        const retry = document.createElement('button');
        retry.className = 'mui-btn mui-btn--sm';
        retry.type = 'button';
        retry.textContent = 'Reintentar';
        error.append('Sin conexión. No se publicó la agenda.', retry);
        const after = next.offsetTop;
        error.replaceChildren();
        if (short !== before.action || long !== before.action || after !== before.next) {
          problems.push(['mensajes', skin, short - before.action, long - before.action, after - before.next]);
        }
      }
      for (const button of [...document.querySelectorAll('[data-recipe]'), null]) {
        if (button) button.click();
        else {
          for (const [key, value] of Object.entries({
            scale: 'lg', density: 'spacious', radius: 'pill', borderWeight: 'strong', navStyle: 'sidebar',
          })) {
            const select = document.getElementById('axis-' + key);
            select.value = value;
            select.dispatchEvent(new Event('input'));
          }
        }
        const skin = button?.dataset.recipe || 'lg + spacious + pill + strong';
        for (const screen of screens) {
          for (const other of screens) other.hidden = other !== screen;
          inspect(screen.id, skin, document.body);
          if (screen.id === 'movimiento') checkLiveMessages(skin);
        }
        for (const id of ['theme', 'create', 'preview']) {
          const dialog = document.getElementById(id);
          dialog.showModal();
          inspect(id, skin, dialog);
          dialog.close();
        }
      }
      return { count, problems };
    });
    assert.deepEqual(report.problems, [], width + 'px · ' + JSON.stringify(report.problems));
    layouts += report.count;
  }
  console.log('Responsive · ' + layouts + ' combinaciones sin desbordamiento ni desplazamientos en los mensajes de prueba');
}
