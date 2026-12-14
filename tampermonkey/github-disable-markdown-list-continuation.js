// ==UserScript==
// @name         GitHub: Disable markdown list auto-continuation
// @namespace    https://github.com/
// @version      1.0
// @description  When pressing Enter on a markdown list line (starts with *, -, 1., - [ ]) in a GitHub textarea, insert a plain newline instead of auto-inserting the next list marker.
// @match        https://github.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

// GitHub has two implementations of this feature:
// 1) React markdown editor (new issue page, new comment boxes). An onKeyDown handler for Enter (without Shift) calls preventDefault() and inserts the list marker itself. It lives in a lazy-loaded chunk (e.g. https://github.githubassets.com/assets/30830-*.js). React listens on its root container, so a capture-phase listener on window runs first and can stop the event from reaching React. The browser's default action (inserting a newline) still happens because we don't call preventDefault().
// 2) Classic textareas (.js-task-list-field, in core-*.js). These listen for beforeinput/input with inputType "insertLineBreak", after the browser has already inserted the newline, and then add the list marker. We swallow those two events and re-dispatch a plain input event so other listeners (autosize, draft saving) still see the change.

(function () {
  'use strict';

  window.addEventListener( 'keydown', ( e ) => {
    const textarea = e.target;
    if ( !( textarea instanceof HTMLTextAreaElement ) ) {
      return;
    }
    // Leave Shift+Enter, Ctrl+Enter (submit), etc. alone. Also leave IME composition alone.
    if ( e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ) {
      return;
    }
    // When the @mention / #issue / :emoji: autocomplete popup is open, the textarea gets aria-expanded="true", and Enter should select the suggestion.
    if ( textarea.getAttribute( 'aria-expanded' ) === 'true' ) {
      return;
    }
    e.stopImmediatePropagation();
  }, true );

  function isClassicLineBreak( e ) {
    return e.inputType === 'insertLineBreak' &&
      e.target instanceof HTMLTextAreaElement &&
      e.target.matches( '.js-task-list-field' );
  }

  window.addEventListener( 'beforeinput', ( e ) => {
    if ( isClassicLineBreak( e ) ) {
      e.stopImmediatePropagation();
    }
  }, true );

  window.addEventListener( 'input', ( e ) => {
    if ( isClassicLineBreak( e ) ) {
      e.stopImmediatePropagation();
      // A plain Event has no inputType, so GitHub's list handler ignores it, but other input listeners still run.
      e.target.dispatchEvent( new Event( 'input', { bubbles: true } ) );
    }
  }, true );
}() );
