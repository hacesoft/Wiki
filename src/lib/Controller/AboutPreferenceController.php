<?php

declare(strict_types=1);

/**
 * Per-aplikační nastavení viditelnosti About; ukládá se jen v konfiguraci vlastní aplikace.
 * typová legenda proměnných – Maďarská notace: o = objekt, s = řetězec; veřejný parametr visibility je smluvní klíč JSON.
 * Historie: 2026-12-03 / 1.3.1 – samostatný administrátorský endpoint pro Core 0.20.9+.
 */
namespace OCA\HcHomeWiki\Controller;

use OCA\HcHomeWiki\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IRequest;

final class AboutPreferenceController extends Controller {
    /**
     * Inicializuje controller. Vstupy: HTTP požadavek a služba konfigurace Nextcloudu.
     * Výstup: instance controlleru; žádné zápisy do konfigurace.
     * @return void
     */
    public function __construct(IRequest $oRequest, private readonly IConfig $oConfig) {
        parent::__construct(Application::APP_ID, $oRequest);
    }

    /**
     * Nastaví viditelnost About pro tuto aplikaci. Standardní middleware Nextcloudu
     * vyžaduje správce a platný CSRF token (záměrně bez výjimek).
     * Vstupy: smluvní JSON klíč visibility; pouze all nebo admin.
     * Výstup: JSONResponse s potvrzením nebo chybou.
     * @param mixed $visibility Smluvní JSON klíč; pouze řetězec all nebo admin.
     * @return JSONResponse Potvrzení uložené hodnoty, nebo 400 bez zápisu.
     * Vedlejší účinek: zápis jediného klíče core_about_visibility pod pevným App ID.
     */
    public function save(mixed $visibility = null): JSONResponse {
        if (!is_string($visibility) || !in_array($visibility, ['all', 'admin'], true)) {
            return new JSONResponse(['error' => 'Unsupported About visibility.'], 400);
        }
        $sVisibility = $visibility;
        $this->oConfig->setAppValue(Application::APP_ID, 'core_about_visibility', $sVisibility);
        return new JSONResponse(['visibility' => $sVisibility]);
    }
}
