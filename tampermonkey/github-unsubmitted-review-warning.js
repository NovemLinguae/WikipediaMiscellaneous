// ==UserScript==
// @name         GitHub: Warn about unsubmitted review comments
// @namespace    https://github.com/
// @version      1.0
// @description  On pull request pages, shows a floating bar at the top of the page when the "Submit review" button says you have draft (pending) code review comments.
// @match        https://github.com/*
// @grant        none
// ==/UserScript==

// This matches all of github.com, not just pull request URLs, because GitHub often navigates without a full page load, and Tampermonkey only injects scripts on full page loads.

(function () {
  'use strict';

  // The number on the "Submit review" button. GitHub's class names contain hashes that can change, so use the data attributes instead.
  const COUNTER_SELECTOR = 'button[data-telemetry-action="pull_requests.review.open"] [data-component="ButtonCounter"]';

  const bar = document.createElement( 'div' );
  bar.setAttribute( 'role', 'status' );
  // The bar is only as wide as its text, and lets clicks through, so that it doesn't block GitHub's sticky toolbar, which holds the "Submit review" button.
  bar.style.cssText = 'position: fixed; top: 0; left: 50%; transform: translateX(-50%); z-index: 2147483647; width: max-content; max-width: 100vw; padding: 8px 20px; border-radius: 0 0 8px 8px; background: #cf222e; color: #fff; font: bold 14px sans-serif; text-align: center; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5); pointer-events: none;';

  function update() {
    const count = document.querySelector( COUNTER_SELECTOR )?.textContent.trim() || '0';
    if ( count === '0' ) {
      bar.remove();
      return;
    }
    const message = `⚠️ You have ${ count } unsubmitted review comment${ count === '1' ? '' : 's' }!`;
    // Only touch the page when something changed, because our own changes also trigger the MutationObserver.
    if ( bar.textContent !== message ) {
      bar.textContent = message;
    }
    if ( !bar.isConnected ) {
      // Attached to <html> rather than <body> because GitHub can replace <body> when navigating.
      document.documentElement.append( bar );
    }
  }

  new MutationObserver( update ).observe( document.documentElement, { childList: true, characterData: true, subtree: true } );
  update();
}() );
