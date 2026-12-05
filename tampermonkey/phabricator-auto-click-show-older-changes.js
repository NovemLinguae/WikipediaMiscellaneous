// ==UserScript==
// @name         Phabricator - Auto-click "Show Older Changes"
// @namespace    https://github.com/NovemLinguae/UserScripts
// @version      1.2
// @description  On phabricator.wikimedia.org, automatically clicks every "Show Older Changes" link, including ones that appear after loading more.
// @match        https://phabricator.wikimedia.org/*
// @grant        none
// ==/UserScript==

(function () {
	'use strict';

	const SELECTOR = '.phui-timeline-older-transactions-are-hidden[data-sigil="show-older-block"] a[data-sigil="show-older-link"]';
	const MAX_WAIT_MS = 60000;
	const attempted = new WeakSet();

	let pending = null;
	let timeout = null;

	function scrollToTop() {
		if ( !/^#\d+$/.test( window.location.hash ) ) {
			window.scrollTo( { top: 0, left: 0, behavior: 'instant' } );
		}
	}

	function clickNext() {
		if ( pending && !pending.isConnected ) {
			clearTimeout( timeout );
			pending = null;
			scrollToTop();
		}
		if ( pending ) {
			return;
		}

		const link = Array.from( document.querySelectorAll( SELECTOR ) )
			.find( ( candidate ) => !attempted.has( candidate ) );
		if ( !link ) {
			return;
		}

		attempted.add( link );
		pending = link;
		timeout = setTimeout( () => {
			if ( link.isConnected ) {
				console.error( 'Phabricator: timed out loading older changes; try clicking the link manually.' );
			}
			pending = null;
			clickNext();
		}, MAX_WAIT_MS );
		link.click();
	}

	function start() {
		new MutationObserver( clickNext ).observe( document.body, { childList: true, subtree: true } );
		clickNext();
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', scrollToTop, { once: true } );
	} else {
		scrollToTop();
	}

	window.addEventListener( 'click', ( event ) => {
		if ( event.target instanceof Element && event.target.closest( SELECTOR ) ) {
			setTimeout( scrollToTop, 0 );
		}
	}, true );

	// Run after the page's load handlers have installed Phabricator's click behavior.
	if ( document.readyState === 'complete' ) {
		setTimeout( start, 0 );
	} else {
		window.addEventListener( 'load', () => setTimeout( start, 0 ), { once: true } );
	}
}());
