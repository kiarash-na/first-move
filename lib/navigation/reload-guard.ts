/** sessionStorage: when this tab last reloaded itself because a file of the page was missing. */
export const RELOAD_KEY = "first-move:reloaded"

/** No second reload within this time: a file that stays away must not start a loop. */
export const RELOAD_PAUSE_MS = 5 * 60_000

/** A page is starting up for this long; after it, somebody may be in the middle of something. */
export const START_MS = 15_000

/** Firefox drops what still loads as soon as somebody leaves the page: no file is missing then. */
export const LEAVING_MS = 3_000

/** The router's own reload, one per missing file. The guard decides for it, and clears its notes. */
const ROUTER_KEY = "tanstack_router_reload:"

/**
 * Inline script for `<head>`: reloads the page once when one of its own scripts or styles does not
 * load. After an update the site no longer has the files of the version before, and for some
 * seconds a page and its files can come from two versions
 * (https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/).
 *
 * It needs no file itself and runs before React. It sees the files a page names and the parts that
 * load later (`vite:preloadError`), but leaves a page alone that only prepares something
 * (`load-ahead.ts`), that holds what a reload would lose (`keep-page.ts`), or that somebody is
 * leaving: Firefox reports the files it drops then as failed, and a reload would take the click
 * back. It reloads only when the site answers, so nobody loses an open page to a dropped
 * connection, and not at all without sessionStorage, where it could not remember it. The browser's
 * Stop button during the first load looks like a missing file, so that page reloads once.
 *
 * The browser runs it only after the styles above it, so it is too late for their error events: a
 * style that failed by then is one without rules.
 */
export const RELOAD_GUARD_SCRIPT = `(function(){var key=${JSON.stringify(RELOAD_KEY)},busy=false,left=-Infinity;
try{Object.keys(sessionStorage).forEach(function(name){if(name.indexOf(${JSON.stringify(ROUTER_KEY)})===0)sessionStorage.removeItem(name)})}catch(e){}
function own(url){return typeof url==="string"&&url.indexOf(location.origin+"/assets/")===0}
function stay(){return window.pageKept||performance.now()-left<${LEAVING_MS}}
addEventListener("beforeunload",function(){left=performance.now()});
function reload(){if(busy)return true;if(stay()||window.pagesAhead&&performance.now()>${START_MS})return false;
try{if(Date.now()-Number(sessionStorage.getItem(key))<${RELOAD_PAUSE_MS})return false;sessionStorage.setItem(key,String(Date.now()))}catch(e){return false}
busy=true;fetch(location.href,{method:"HEAD",cache:"no-store"}).then(function(answer){if(answer.status>=500||stay())throw answer;location.reload()}).catch(function(){busy=false;sessionStorage.removeItem(key)});return true}
addEventListener("error",function(event){var file=event.target;if(file&&(own(file.src)&&file.tagName==="SCRIPT"||own(file.href)&&file.rel==="stylesheet"))reload()},true);
addEventListener("vite:preloadError",function(event){if(!reload()&&event.payload)event.payload.message="Missing file: "+event.payload.message});
function empty(style){try{return !style.sheet.cssRules.length}catch(e){return true}}
document.querySelectorAll('link[rel="stylesheet"]').forEach(function(style){if(own(style.href)&&empty(style))reload()})})()`
