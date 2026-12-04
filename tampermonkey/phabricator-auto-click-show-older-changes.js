// ==UserScript==
// @name         Phabricator - Auto-click "Show Older Changes"
// @namespace    https://github.com/NovemLinguae/UserScripts
// @version      1.0
// @description  On phabricator.wikimedia.org, automatically clicks every "Show Older Changes" link, including ones that appear after loading more.
// @match        https://phabricator.wikimedia.org/*
// @grant        none
// ==/UserScript==

(function () {
	'use strict';

	const SELECTOR = '.phui-timeline-older-transactions-are-hidden[data-sigil="show-older-block"] a[data-sigil="show-older-link"]';
	const POLL_MS = 500;
	const MAX_WAIT_MS = 60000;

	let clicking = false;

	function clickNext() {
		const link = document.querySelector( SELECTOR );
		if ( !link ) {
			return false;
		}
		// Avoid re-clicking the same link while its request is still in flight.
		if ( link.dataset.autoClicked ) {
			return true;
		}
		link.dataset.autoClicked = '1';
		link.click();
		return true;
	}

	function run() {
		if ( clicking ) {
			return;
		}
		clicking = true;
		const start = Date.now();
		const timer = setInterval( () => {
			// Keep polling until no links remain; loaded content replaces the old block, revealing new links.
			const found = clickNext();
			if ( !found || Date.now() - start > MAX_WAIT_MS ) {
				clearInterval( timer );
				clicking = false;
			}
		}, POLL_MS );
	}

	run();

	// Handle content added dynamically after load (e.g. when a new block appears).
	new MutationObserver( () => {
		if ( !clicking && document.querySelector( SELECTOR ) ) {
			run();
		}
	} ).observe( document.body, { childList: true, subtree: true } );
}());
