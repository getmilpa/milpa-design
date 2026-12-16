/** Montar los ejemplos estáticos sin ejecutar scripts ni cargar recursos externos. */
export async function auditExamples(browser, file, catalog, axePath) {
  const page = await browser.newPage({ offline: true });
  try {
    await page.setViewportSize({ width: 1050, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => route.abort());
    await page.setContent(`<!doctype html><html lang="es-MX">
      <title>Ejemplos de Milpa</title>
      <body style="background:var(--bg);color:var(--text);font:var(--text-base)/1.5 var(--font-body);padding:2rem">
        <div id="example"></div>
      </body></html>`);
    const pkg = JSON.parse(file('package.json'));
    for (const id of ['css', 'motion.css', 'primitives.css', 'components.css', 'artifacts.css', 'layouts.css']) {
      await page.addStyleTag({ content: file(pkg.exports['./' + id]) });
    }
    await page.addScriptTag({ path: axePath });
    const cases = catalog.flatMap(entry => JSON.parse(file(entry.path)).examples
      .map(({ title, html }) => ({ name: entry.name, title, html })));
    const failures = await page.evaluate(async cases => {
      const issues = [];
      const holder = document.getElementById('example');
      const tpl = document.createElement('template');
      for (const contrast of ['standard', 'high']) for (const theme of ['dark', 'light']) {
        Object.assign(document.documentElement.dataset, { theme, contrast });
        for (const { name, title, html } of cases) {
          tpl.innerHTML = html;
          for (const el of tpl.content.querySelectorAll('script, link, iframe, object, embed, style')) el.remove();
          for (const el of tpl.content.querySelectorAll('*')) {
            for (const key of el.getAttributeNames()) {
              if (/^(on|src|poster)/i.test(key)) el.removeAttribute(key);
            }
          }
          holder.replaceChildren(tpl.content);
          const dialog = holder.querySelector('dialog');
          if (dialog && !dialog.open) dialog.showModal();
          const { violations } = await window.axe.run(holder, { resultTypes: ['violations'] });
          for (const issue of violations) {
            issues.push([theme, contrast, name, title, issue.id, issue.nodes.map(n => [n.target, n.failureSummary])]);
          }
          if (dialog?.open) dialog.close();
        }
      }
      return issues;
    }, cases);
    if (failures.length) throw new Error('Ejemplos con infracciones · ' + JSON.stringify(failures));
    console.log('Contratos · ' + cases.length + ' ejemplos en ambos modos y perfiles sin infracciones detectadas');
  } finally {
    await page.close();
  }
}
