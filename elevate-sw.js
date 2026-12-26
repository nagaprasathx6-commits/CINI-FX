"use strict";
const BASE=new URL(self.registration.scope);
const CACHE="cinifx-elevate-shell-v2";
const paths=["index.html","workspace-home.html","cinifx-workspace.css?v=cinematic-restore-1","cinifx-workspace.js?v=cinematic-restore-1","cinifx-feedback.js?v=3","elevate-home.css?v=1","elevate-lens.svg","elevate-studio-thumb.webp","elevate-student-thumb.webp","elevate-founder-thumb.webp","logo.jpg","privacy.html","elevate-offline.js","elevate-manifest.json"];
const whitelist=new Set(paths.map(p=>new URL(p,BASE).href));
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...whitelist]))));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("cinifx-elevate-shell-")&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 // Never intercept other sites, sibling Pages apps, private uploads or non-GET requests.
 if(req.method!=="GET"||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;
 const homeNavigation=req.mode==="navigate"&&(u.pathname===BASE.pathname||u.pathname===new URL("index.html",BASE).pathname);
 if(whitelist.has(u.href)||homeNavigation){
  const fallback=homeNavigation?new URL("index.html",BASE).href:u.href;
  event.respondWith(fetch(req).catch(()=>caches.open(CACHE).then(c=>c.match(fallback)).then(r=>r||Response.error())));
 }else if(req.mode==="navigate"&&u.pathname===new URL("home.html",BASE).pathname){
  // Keep the original cinematic home online; offer the cached tool directory offline.
  event.respondWith(fetch(req).catch(()=>caches.open(CACHE).then(c=>c.match(new URL("workspace-home.html",BASE).href)).then(r=>r||Response.error())));
 }else if(req.mode==="navigate"){
  event.respondWith(fetch(req).catch(()=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tool unavailable offline</title><body style="font:16px system-ui;padding:24px;background:#101722;color:#f2f6ff"><h1>Tool unavailable offline</h1><p>Reconnect to open this tool. Your local project data has not been cleared by this cache.</p><a style="color:#8ecbff" href="'+BASE.pathname+'workspace-home.html">Return to workspace</a></body></html>',{status:503,headers:{"Content-Type":"text/html; charset=utf-8"}})));
 }
});
