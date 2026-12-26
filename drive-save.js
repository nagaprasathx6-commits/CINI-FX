(() => {
  'use strict';
  // Public OAuth web client ID only. NEVER place a client secret here.
  const CLIENT_ID = '';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const GIS = 'https://accounts.google.com/gsi/client';
  const MAX = 250 * 1000 * 1000, SMALL = 5 * 1000 * 1000, CHUNK = 4 * 1024 * 1024;
  const endpoint = 'https://www.googleapis.com/upload/drive/v3/files';
  const id = n => document.getElementById(n);
  const connect = id('connect'), disconnect = id('disconnect'), chooser = id('file'), confirm = id('confirm'), upload = id('upload'), cancel = id('cancel'), prog = id('progress');
  const configured = /^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(CLIENT_ID);
  let token = '', expiry = 0, timer = null, file = null, busy = false, loading = false, authPending = false, gisReady = false, ctrl = null;
  const status = (which, msg, cls = '') => { const e = id(which); e.textContent = msg; e.className = 'status' + (cls ? ' ' + cls : ''); };
  const formatBytes = n => n >= 1e6 ? (n/1e6).toFixed(2) + ' MB' : n >= 1e3 ? (n/1e3).toFixed(1) + ' KB' : n + ' bytes';
  const valid = () => token && Date.now() < expiry;
  function update() {
    const connected = !!valid();
    connect.disabled = !configured || connected || loading || authPending || busy;
    connect.textContent = !configured ? 'Connection not available' : connected ? 'Connected to Google Drive' : loading ? 'Loading Google connection…' : authPending ? 'Waiting for Google…' : gisReady ? 'Choose Google account' : 'Connect to Google Drive';
    disconnect.hidden = !connected;
    disconnect.disabled = busy;
    chooser.disabled = !configured || busy;
    confirm.disabled = busy || !file || !connected;
    upload.disabled = busy || !file || !connected || !confirm.checked;
    cancel.hidden = !busy;
    if(parent!==window)parent.postMessage({type:'cinifx:lifecycle',version:1,busy,dirty:!!file,detail:busy?'Drive upload in progress. Wait for completion or cancel it.':file?'Selected file not uploaded.':''},location.origin);
  }
  window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.type==='cinifx:lifecycle-query'&&e.data.version===1)update()});
  window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=''}});
  function forget() {
    token = ''; expiry = 0; clearTimeout(timer); timer = null; confirm.checked = false;
    update();
  }
  function expire() {
    if (ctrl) ctrl.abort();
    forget(); status('connectionStatus', 'Your connection expired. Choose your Google account again.'); 
  }
  function loadGIS() {
    if (gisReady || loading) return;
    loading = true; update(); status('connectionStatus', 'Loading Google’s authorization library…');
    const script = document.createElement('script');
    script.src = GIS; script.async = true;
    let settled = false;
    function failed() {
      if (settled) return; settled = true; loading = false; script.remove();
      status('connectionStatus', 'Could not load Google authorization. Check your connection or use manual upload.', 'error'); update();
    }
    const timeout = setTimeout(failed, 15000);
    script.onload = () => {
      if (settled) return; clearTimeout(timeout);
      if (!window.google?.accounts?.oauth2?.initTokenClient) { failed(); return; }
      settled = true; loading = false; gisReady = true;
      status('connectionStatus', 'Ready. Choose Google account to open Google’s consent screen.'); update();
    };
    script.onerror = () => { clearTimeout(timeout); failed(); };
    document.head.append(script);
  }
  function authError() {
    authPending = false; status('connectionStatus', 'Google authorization was canceled or could not complete. Try again or upload manually.', 'error'); update();
  }
  connect.addEventListener('click', () => {
    if (!configured || busy || valid() || loading || authPending) return;
    if (!gisReady) { loadGIS(); return; }
    authPending = true; update(); status('connectionStatus', 'Waiting for your Google account selection and consent.');
    try {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPE,
        include_granted_scopes: false,
        callback: response => {
          authPending = false;
          if (response.error || !response.access_token) { authError(); return; }
          // Refuse a token containing any broader permissions. No user profile read.
          const granted = (response.scope || '').trim().split(/\s+/).filter(Boolean);
          if (granted.length !== 1 || granted[0] !== SCOPE) {
            try { google.accounts.oauth2.revoke(response.access_token, () => {}); } catch (_) {}
            status('connectionStatus', 'Unexpected Google permission response. Connection refused.', 'error'); update(); return;
          }
          const seconds = Number(response.expires_in);
          if (!Number.isFinite(seconds) || seconds <= 30) { authError(); return; }
          token = response.access_token; expiry = Date.now() + Math.min(seconds - 15, 3600) * 1000;
          clearTimeout(timer); timer = setTimeout(expire, Math.max(1, expiry - Date.now()));
          confirm.checked = false;
          status('connectionStatus', 'Connected. Files are sent only when you explicitly confirm and press Upload.', 'success'); update();
        },
        error_callback: authError
      });
      client.requestAccessToken({ prompt: 'select_account' });
    } catch (_) { authError(); }
  });
  disconnect.addEventListener('click', () => {
    if (busy) return; const old = token; forget();
    status('connectionStatus', 'Disconnected locally. Revoking Google permission…');
    if (!old || !gisReady) { status('connectionStatus', 'Disconnected locally. Manage access in your Google account.'); return; }
    try {
      let done = false; const timeout = setTimeout(() => { if (!done && !valid() && !authPending) status('connectionStatus', 'Disconnected locally. Revocation unconfirmed; manage access in your Google account.'); }, 6000);
      google.accounts.oauth2.revoke(old, res => {
        done = true; clearTimeout(timeout);
        if (valid() || authPending) return;
        status('connectionStatus', res?.successful ? 'Disconnected and Google permission revoked.' : 'Disconnected locally. Revocation unconfirmed; manage access in your Google account.');
      });
    } catch (_) { status('connectionStatus', 'Disconnected locally. Revocation unconfirmed; manage access in your Google account.'); }
  });
  chooser.addEventListener('change', () => {
    file = chooser.files[0] || null; confirm.checked = false;
    if (file && file.size > MAX) { file = null; chooser.value = ''; status('uploadStatus', 'That file exceeds the 250 MB limit. Use manual Google Drive upload instead.', 'error'); }
    else status('uploadStatus', file ? 'File ready. No upload has started.' : 'Waiting for a file and connection.');
    id('fileInfo').textContent = file ? file.name + ' · ' + formatBytes(file.size) : 'No file selected.';
    update();
  });
  confirm.addEventListener('change', update);
  cancel.addEventListener('click', () => { if (ctrl) ctrl.abort(); });
  function contentType(f) { return /^[\w.+-]+\/[\w.+-]+$/.test(f.type) ? f.type : 'application/octet-stream'; }
  function safeSession(location) {
    if (!location) throw Error('Google did not return an upload session. Try manual upload.');
    const u = new URL(location);
    if (u.origin !== 'https://www.googleapis.com' || !u.pathname.startsWith('/upload/drive/v3/files') || u.username || u.password) throw Error('Unexpected upload destination. Upload refused.');
    return u.href;
  }
  const mkURL = mode => endpoint + '?uploadType=' + mode + '&fields=id%2Cname%2Csize';
  async function request(url, options, signal) {
    if (!valid()) throw Error('Google connection expired. Reconnect and try again.');
    return fetch(url, {...options, credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer', headers:{ ...options.headers, Authorization:'Bearer ' + token }, signal});
  }
  function checkResponse(r) { 
    if (r.status === 401) { forget(); status('connectionStatus', 'Google connection expired. Reconnect.'); throw Error('Google connection expired.'); }
    if (!r.ok) throw Error('Google Drive returned status ' + r.status + '. Check quota, permissions, or use manual upload.'); 
  }
  function setProgress(n,total) { prog.value = Math.round(total ? 100*n/total : 100); }
  async function transfer(f, signal) {
    const type = contentType(f), meta = JSON.stringify({name:f.name,mimeType:type});
    if (f.size <= SMALL) {
      const bytes = crypto.getRandomValues(new Uint32Array(4)), boundary = 'cinifx_' + Array.from(bytes,x=>x.toString(16)).join('_');
      const body = new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+meta+'\r\n--'+boundary+'\r\nContent-Type: '+type+'\r\n\r\n', f, '\r\n--'+boundary+'--\r\n']);
      const r = await request(mkURL('multipart'), {method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body},signal);
      checkResponse(r); setProgress(f.size,f.size); return r.json();
    }
    const first = await request(mkURL('resumable'), {method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(f.size)},body:meta},signal);
    checkResponse(first); const url = safeSession(first.headers.get('Location'));
    let n=0;
    while (n < f.size) {
      const end = Math.min(n+CHUNK,f.size);
      const r = await request(url,{method:'PUT',headers:{'Content-Type':type,'Content-Range':'bytes '+n+'-'+(end-1)+'/'+f.size},body:f.slice(n,end,type)},signal);
      if (r.status === 308) {
        const range = /^bytes=0-(\d+)$/.exec(r.headers.get('Range') || '');
        const next = range ? Number(range[1])+1 : 0;
        if (next <= n || next > end || next >= f.size || next % (256*1024)) throw Error('Google could not confirm upload progress. Try again or upload manually; check Drive first for duplicates.');
        n = next; setProgress(n,f.size); continue;
      }
      checkResponse(r);
      if (end !== f.size) throw Error('Unexpected completion response. Check Drive before retrying.');
      setProgress(end,f.size); return r.json();
    }
    throw Error('Upload completion could not be confirmed.');
  }
  upload.addEventListener('click', async () => {
    if (busy || !file || !valid() || !confirm.checked) return;
    const chosen = file; busy = true; ctrl = new AbortController(); prog.hidden = false; prog.value = 0;
    status('uploadStatus', 'Uploading the selected file directly to Google Drive…'); update();
    try {
      const result = await transfer(chosen, ctrl.signal);
      if (!result || typeof result.id !== 'string' || !result.id) throw Error('Google did not confirm a saved file. Check Drive before retrying.');
      status('uploadStatus', 'Saved to your authorized Google Drive: ' + chosen.name + '.', 'success');
      file = null; chooser.value = ''; id('fileInfo').textContent = 'No file selected.';
    } catch (e) {
      status('uploadStatus', e.name === 'AbortError' ? 'Upload stopped. If Google already received the final data, the file may still be present. Check Drive before retrying.' : (e instanceof TypeError ? 'Network error or blocked Google request. Check Drive before retrying.' : (e.message || 'Upload failed.')), 'error');
    } finally { busy = false; ctrl = null; confirm.checked = false; update(); }
  });
  status('connectionStatus', configured ? 'Not connected. Google authorization loads only when you choose Connect.' : 'Google Drive connection is awaiting OAuth configuration. Manual upload below is available now.');
  if(!configured){id('fileInfo').textContent='File selection is unavailable until direct Drive connection is configured.';id('uploadStatus').textContent='Use the official Google Drive upload option below.';id('manual-link').className='primary';id('availability').textContent='Manual upload available · direct connection not configured';}
  update();
})();
