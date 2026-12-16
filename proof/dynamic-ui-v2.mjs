import { $, navigation, tabs } from './dynamic-ui-v2/ui.mjs';
import { theme } from './dynamic-ui-v2/theme.mjs';
import { agenda } from './dynamic-ui-v2/agenda.mjs';
import { board } from './dynamic-ui-v2/board.mjs';
import { content } from './dynamic-ui-v2/content.mjs';
import { motionLab } from './dynamic-ui-v2/motion.mjs';
import { catalog } from './dynamic-ui-v2/catalog.mjs';

function error(cause) {
  $('#boot-error').hidden = false;
  $('#boot-error').textContent = 'No se pudo abrir la prueba. Usa npm run proof desde la raíz del repositorio.';
  console.error(cause);
}

try {
  $('#boot-error').hidden = true;
  theme().catch(error);
  agenda();
  board();
  content();
  motionLab();
  catalog().catch(error);
  tabs();
  navigation();
} catch (cause) {
  error(cause);
}
