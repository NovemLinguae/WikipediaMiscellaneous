// From the repository root: node --test tampermonkey\phabricator-auto-click-show-older-changes.test.js

const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const test = require( 'node:test' );
const vm = require( 'node:vm' );

const script = fs.readFileSync( path.join( __dirname, 'phabricator-auto-click-show-older-changes.js' ), 'utf8' );

function setup( readyState = 'loading', hash = '' ) {
	const timers = new Map();
	const errors = [];
	const scrolls = [];
	const listeners = {};
	let nextTimer = 0;
	let load;
	let mutation;
	let links = [];
	class Element {
		constructor( matches = true ) { this.matches = matches; }
		closest() { return this.matches ? this : null; }
	}
	const context = {
		document: {
			readyState,
			body: {},
			addEventListener: ( event, callback ) => { listeners[ event ] = callback; },
			querySelectorAll: () => links.filter( ( link ) => link.isConnected )
		},
		window: {
			location: { hash },
			scrollTo: ( options ) => scrolls.push( options ),
			addEventListener: ( event, callback ) => {
				if ( event === 'load' ) {
					load = callback;
				} else {
					listeners[ event ] = callback;
				}
			}
		},
		Element,
		MutationObserver: class {
			constructor( callback ) { mutation = callback; }
			observe() {}
		},
		setTimeout: ( callback, delay ) => {
			const id = ++nextTimer;
			timers.set( id, { callback, delay } );
			return id;
		},
		clearTimeout: ( id ) => timers.delete( id ),
		console: { error: ( message ) => errors.push( message ) }
	};
	vm.runInNewContext( script, context );
	return {
		errors,
		scrolls,
		window: context.window,
		setLinks: ( value ) => { links = value; },
		load: () => load(),
		domContentLoaded: () => listeners.DOMContentLoaded(),
		click: ( matches = true ) => listeners.click( { target: new Element( matches ) } ),
		mutate: () => mutation(),
		runTimer: ( delay ) => {
			const timer = Array.from( timers ).find( ( [ , item ] ) => item.delay === delay );
			assert.ok( timer, `No timer with delay ${ delay }` );
			timers.delete( timer[ 0 ] );
			timer[ 1 ].callback();
		}
	};
}

function makeLink() {
	return {
		isConnected: true,
		dataset: { autoClicked: '1' },
		clicks: 0,
		click() { this.clicks++; }
	};
}

test( 'waits for page load and clicks marked and subsequently inserted links once', () => {
	const page = setup();
	const first = makeLink();
	page.setLinks( [ first ] );
	assert.equal( first.clicks, 0 );
	page.load();
	page.runTimer( 0 );
	assert.equal( first.clicks, 1 );
	page.mutate();
	assert.equal( first.clicks, 1 );

	first.isConnected = false;
	const second = makeLink();
	page.setLinks( [ second ] );
	page.mutate();
	assert.equal( second.clicks, 1 );

	second.isConnected = false;
	page.setLinks( [] );
	page.mutate();
	const later = makeLink();
	page.setLinks( [ later ] );
	page.mutate();
	assert.equal( later.clicks, 1 );
	assert.deepEqual( page.errors, [] );
} );

test( 'reports a stalled load without repeatedly clicking the same link', () => {
	const page = setup( 'complete' );
	const link = makeLink();
	page.setLinks( [ link ] );
	page.runTimer( 0 );
	page.runTimer( 60000 );
	page.mutate();
	assert.equal( link.clicks, 1 );
	assert.match( page.errors[ 0 ], /timed out/ );
} );

test( 'scrolls on DOM readiness, clicks, and completed older-change loads', () => {
	const page = setup();
	const first = makeLink();
	page.setLinks( [ first ] );
	assert.equal( page.scrolls.length, 0 );
	page.domContentLoaded();
	assert.equal( page.scrolls.length, 1 );
	page.load();
	page.runTimer( 0 );
	page.click();
	page.runTimer( 0 );
	assert.equal( page.scrolls.length, 2 );
	first.isConnected = false;
	page.setLinks( [] );
	page.mutate();
	assert.equal( page.scrolls.length, 3 );
	assert.equal( page.scrolls[ 2 ].top, 0 );
	page.click( false );
	assert.equal( page.scrolls.length, 3 );
} );

test( "doesn't scroll when the URL ends in a comment number (let Phab jump to that comment as normal)", () => {
	const page = setup( 'complete', '#7124602' );
	const link = makeLink();
	page.setLinks( [ link ] );
	page.runTimer( 0 );
	page.click();
	page.runTimer( 0 );
	link.isConnected = false;
	page.setLinks( [] );
	page.mutate();
	assert.equal( page.scrolls.length, 0 );

	page.window.location.hash = '';
	page.click();
	page.runTimer( 0 );
	assert.equal( page.scrolls.length, 1 );
	page.window.location.hash = '#123';
	page.click();
	page.runTimer( 0 );
	assert.equal( page.scrolls.length, 1 );
	page.window.location.hash = '#reply';
	page.click();
	page.runTimer( 0 );
	assert.equal( page.scrolls.length, 2 );
} );
