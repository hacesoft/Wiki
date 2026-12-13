<?php
declare(strict_types=1);
/**
 * 2026-12-13 / 1.3.6: Barevná ikona Wiki v přihlášeném rozhraní Nextcloudu.
 * 1.3.8: Pouze CSS; žádné plošné změny odkazů nebo obrázků v DOM.
 * Maďarská notace: o = objekt.
 */
namespace OCA\HcHomeWiki\Listener;
use OCA\HcHomeWiki\AppInfo\Application;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Util;

/** @implements IEventListener<BeforeTemplateRenderedEvent> */
final class NavigationStyleListener implements IEventListener {
    /** CZ: Načte omezený styl ikon na přihlášených stránkách. Vstup: událost $oEvent. Výstup: void. */
    public function handle(Event $oEvent): void {
        if (!$oEvent instanceof BeforeTemplateRenderedEvent || !$oEvent->isLoggedIn()) {
            return;
        }
        Util::addStyle(Application::APP_ID, 'navigation');
    }
}
