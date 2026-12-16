<?php

/** Prueba de las entradas públicas de Dynamic UI en una aplicación temporal. */
declare(strict_types=1);

use Milpa\AppRuntime\Web\Controllers\LiveComponentPageController;
use Milpa\AppRuntime\Web\Controllers\LiveController;
use Milpa\AppRuntime\Web\LivePlugin;
use Milpa\Auth\Actor;
use Milpa\Auth\ActorType;
use Milpa\Auth\AuthContext;
use Milpa\Auth\Http\AuthenticateMiddleware;
use Milpa\Command\Operation;
use Milpa\Container\DIContainer;
use Milpa\Runtime\Kernel;
use Nyholm\Psr7\ServerRequest;
use Nyholm\Psr7\Stream;

$runtime = $argv[1] ?? dirname(__DIR__, 2) . '/getmilpa-app-runtime';
require $runtime . '/vendor/autoload.php';

function readSpec(string $path): array
{
    return json_decode(file_get_contents(dirname(__DIR__) . '/' . $path . '.json'), true, 512, JSON_THROW_ON_ERROR);
}

function check(bool $ok, string $reason): void
{
    if (!$ok) {
        throw new RuntimeException($reason);
    }
}

function session(string $root, string $secret): DIContainer
{
    $container = new DIContainer();
    $kernel = Kernel::boot([
        'root' => $root,
        'container' => $container,
        'config' => ['live' => ['secret' => $secret]],
        'plugins' => [LivePlugin::class],
    ]);
    $container->registerService(Kernel::class, $kernel);

    return $container;
}

function invoke(DIContainer $app, string $name, array $params): array
{
    foreach ($app->get(Kernel::class)->plugins() as $plugin) {
        if (!$plugin instanceof LivePlugin) {
            continue;
        }
        foreach ($plugin->operations() as $operation) {
            if ($operation instanceof Operation && $operation->name === $name) {
                $result = ($operation->handler)($params);
                check(($result['ok'] ?? false) === true, $name . ' · ' . ($result['reason'] ?? 'operación rechazada'));

                return $result;
            }
        }
    }

    throw new RuntimeException('Operación ausente · ' . $name);
}

// El actor de la prueba sólo puede seleccionar pestañas y plegar paneles.
function authenticated(ServerRequest $request): ServerRequest
{
    $actor = new Actor('design-fixture', ActorType::Service, [
        'milpa:component:tabs:select',
        'milpa:component:disclosure:toggle',
    ]);

    return $request->withAttribute(AuthenticateMiddleware::ATTRIBUTE, AuthContext::authenticated($actor));
}

function liveAction(DIContainer $app, string $html, string $selector, string $action, array $payload): array
{
    $doc = new DOMDocument();
    $doc->loadHTML($html, LIBXML_NOERROR | LIBXML_NONET | LIBXML_NOWARNING);
    $xpath = new DOMXPath($doc);
    $id = $xpath->evaluate('string(//*[@data-milpa-component-id and ' . $selector . ']/@data-milpa-component-id)');
    check($id !== '', 'Falta la primitiva para ' . $action);
    $state = $xpath->evaluate('string(//script[@data-milpa-state="' . $id . '"])');
    $boot = $doc->getElementById('milpa-live-boot')?->textContent;
    check($state !== '' && $boot !== null, 'Falta el estado inicial para ' . $action);
    $wire = json_decode($boot, true, 512, JSON_THROW_ON_ERROR);
    $wire['state'] = html_entity_decode($state, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $wire['action'] = $action;
    $wire['payload'] = $payload;
    $request = authenticated(new ServerRequest('POST', '/live'))
        ->withBody(Stream::create(json_encode($wire, JSON_THROW_ON_ERROR)));
    $response = $app->get(LiveController::class)->handle($request);
    $body = json_decode((string) $response->getBody(), true, 512, JSON_THROW_ON_ERROR);
    check($response->getStatusCode() === 200, 'POST /live · ' . $action . ' · ' . ($body['error'] ?? $response->getStatusCode()));
    check(empty($body['errors']) && isset($body['html']), 'Respuesta sin HTML en ' . $action);

    return $body;
}

function pageHtml(DIContainer $app, string $name): string
{
    $request = (new ServerRequest('GET', '/live/page'))->withQueryParams(['component' => $name]);
    $response = $app->get(LiveComponentPageController::class)->show(authenticated($request));
    check($response->getStatusCode() === 200, 'No se pudo servir la pantalla ' . $name);

    return (string) $response->getBody();
}

$temp = sys_get_temp_dir() . '/milpa-design-' . bin2hex(random_bytes(12));
if (!mkdir($temp, 0700)) {
    throw new RuntimeException('No se pudo crear la aplicación temporal.');
}
try {
    $secret = bin2hex(random_bytes(32));
    $author = session($temp, $secret);
    $base = 'examples/dynamic-ui/';
    foreach (['status-label', 'training-session', 'membership-summary'] as $name) {
        invoke($author, 'component:define', readSpec($base . 'words/' . $name));
    }

    // Una segunda sesión debe poder descubrir las palabras sin retener el contenedor original.
    $app = session($temp, $secret);
    $training = readSpec($base . 'screens/training');
    $membership = readSpec($base . 'screens/membership');
    foreach ([$training, $membership] as $screen) {
        $declared = invoke($app, 'screen:declare', $screen);
        check(($declared['evidence']['predicate'] ?? '') === 'served', 'Falta evidencia de pantalla servida.');
    }
    $html = pageHtml($app, $training['name']);
    foreach (['Técnica de saque', 'Grupo completo', 'En espera', 'role="progressbar"', '<details'] as $text) {
        check(str_contains($html, $text), 'Falta en training · ' . $text);
    }
    $closed = liveAction($app, $html, '@data-milpa-controlled="true"', 'toggle', ['open' => false]);
    check(isset($closed['data']['open']) && $closed['data']['open'] === false, 'El panel permaneció abierto.');
    $html = pageHtml($app, $membership['name']);
    foreach (['MX$840.00', 'Membresía activa', 'role="tablist"'] as $text) {
        check(str_contains($html, $text), 'Falta en membership · ' . $text);
    }
    check(!str_contains($html, 'Renovación pendiente'), 'El predicado de renovación no ocultó el aviso.');
    $selected = liveAction($app, $html, '@data-active-tab', 'select', ['tab' => 'contact']);
    check(str_contains($selected['html'], 'data-active-tab="contact"'), 'La pestaña de contacto no se activó.');
    $training['name'] .= '-confirmed';
    unset($training['props']['state']);
    invoke($app, 'screen:declare', $training);
    $html = pageHtml($app, $training['name']);
    check(str_contains($html, 'Reserva confirmada') && !str_contains($html, 'Grupo completo'), 'El estado por defecto es incorrecto.');

    foreach (readSpec('theme.contract')['safeThemeMorph']['recipes'] as $recipe) {
        $spec = $recipe['spec'];
        invoke($app, 'ui:theme:set', $spec);
        $html = pageHtml($app, $membership['name']);
        check(str_contains($html, 'data-theme="' . $spec['mode'] . '"'), 'Modo inesperado en ' . $recipe['name']);
    }
    echo "app-runtime · 3 palabras, 2 pantallas, 2 acciones POST /live, predicados y 5 recetas · PASS\n";
} finally {
    $files = new RecursiveDirectoryIterator($temp, FilesystemIterator::SKIP_DOTS);
    foreach (new RecursiveIteratorIterator($files, RecursiveIteratorIterator::CHILD_FIRST) as $file) {
        if ($file->isDir() && !$file->isLink()) {
            rmdir($file->getPathname());
        } else {
            unlink($file->getPathname());
        }
    }
    rmdir($temp);
}
