<?php

/** Fragmento de prueba local, generado por las seis primitivas de milpa/live-web. */
declare(strict_types=1);

use Milpa\Live\Adapters\Alpine\AlpineRuntimeAdapter;
use Milpa\Live\Components\Primitives\BadgeComponent;
use Milpa\Live\Components\Primitives\CalloutComponent;
use Milpa\Live\Components\Primitives\DisclosureComponent;
use Milpa\Live\Components\Primitives\ProgressComponent;
use Milpa\Live\Components\Primitives\StackComponent;
use Milpa\Live\Components\Primitives\TabsComponent;
use Milpa\Live\Rendering\PrimitivesHtmlRenderer;
use Milpa\Live\Transport\XhtmlStateTransferCodec;
use Milpa\Live\ValueObjects\ComponentContext;
use Milpa\Live\ValueObjects\RenderRequest;

require $argv[1] . '/vendor/autoload.php';

$renderer = new PrimitivesHtmlRenderer(new AlpineRuntimeAdapter(), new XhtmlStateTransferCodec());
$cases = [
    'stack' => [new StackComponent(), ['gap' => 'sm', 'dividers' => true, 'childrenHtml' => '<div>Uno</div><div>Dos</div>']],
    'cluster' => [new StackComponent(), ['direction' => 'horizontal', 'gap' => 'lg', 'align' => 'center', 'wrap' => true, 'childrenHtml' => '<b>A</b><b>B</b>']],
    'badge' => [new BadgeComponent(), ['label' => 'Confirmada', 'tone' => 'success', 'dot' => true]],
    'callout' => [new CalloutComponent(), ['title' => 'Confirmación', 'body' => 'Sesión publicada.', 'tone' => 'success']],
    'progress' => [new ProgressComponent(), ['label' => 'Publicando', 'indeterminate' => true]],
    'tabs' => [new TabsComponent(), ['variant' => 'pill', 'activeTab' => 'a', 'tabs' => [
        ['id' => 'a', 'label' => 'Inicio', 'content' => 'Activa'],
        ['id' => 'b', 'label' => 'Fin', 'content' => 'Inactiva'],
    ]]],
    'disclosure' => [new DisclosureComponent(), ['title' => 'Notas', 'body' => 'Pista 4', 'open' => true]],
];

foreach ($cases as $key => [$component, $props]) {
    echo $renderer->render($component, new RenderRequest(new ComponentContext('proof-' . $key), $props))->output;
}
