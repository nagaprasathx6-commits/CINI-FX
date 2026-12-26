(() => {
 "use strict";
 if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
 window.addEventListener("load",()=>navigator.serviceWorker.register("elevate-sw.js",{scope:"./"}).catch(()=>{}),{once:true});
})();
