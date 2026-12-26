# CINI FX • Optional Google Drive file save

The standalone utility is intentionally **not connected to a Google OAuth project** yet. The public files ship with an empty OAuth client ID, a clear disabled connection state, and a manual Google Drive upload link. None of the existing editors need an account. The page only uploads a selected local file after the user opts into connecting, picks a Google account, authorizes the requested scope and checks the explicit confirmation.

## Configure an authorized production web client

1. In the CINI FX owner's Google Cloud project enable **Google Drive API**, then configure the Google Auth platform consent screen (public-facing branding, support/developer contact, audience status, accurate privacy disclosure, authorized domains and any required verification).
2. In OAuth clients create a **Web application** client. Add exact authorized JavaScript origin:
   `https://nagaprasathx6-commits.github.io` (no path or trailing slash). Do not reuse someone else's client. If Google requires domain verification, complete it with Google's supported flow. Only test users can consent while a project is in testing; do not call it public until configured and verified as applicable.
3. Configure the only requested scope as `https://www.googleapis.com/auth/drive.file`. This is the per-file, non-sensitive Drive scope and does not permit browsing all user files. The utility asks for no profile, email, or broad Drive scope and disables incremental scope expansion.
4. Insert the **public** web client ID into `CLIENT_ID` at the beginning of `drive-save.js`. Never place a client secret, API key, access token, refresh token or credential anywhere in this public website. This user-present browser token flow does not need a backend secret.
5. Deploy the three files. For a real authorization test, use a test user and a harmless newly created file; verify the file is in that account and not any other, then disconnect and revoke. Test popups on desktop/mobile. Google may disallow OAuth in embedded/native WebViews; offer the normal browser standalone page rather than bypassing restrictions. If host header policy interferes with popup communication, use a host supporting the documented `Cross-Origin-Opener-Policy: same-origin-allow-popups` setup. GitHub Pages response headers are not customizable in this repository.

## Privacy and implementation
- Nothing loads from Google until the user explicitly clicks Connect; loading the official library is one explicit click and launching the account picker is another to preserve browser popup gestures. No token is stored to disk, URL, local/session storage, server, database or logs; expiration erases local state and disconnect attempts provider revocation.
- The selected file stays local until the separate confirmation checkbox and Upload button. Uploads go to `https://www.googleapis.com/upload/drive/v3/files` using an in-memory bearer token. Small files use multipart/related, larger up to 250 MB use 4 MiB aligned resumable chunks. Resumable destinations are allowlisted to the real Drive API host/path. No file listing, secret, account collection, app-side cloud storage, background sync or automatic upload.
- Files go to the selected account's My Drive root, without public sharing or deleting/modifying existing files. Cancel/network errors can leave a completed file; check Drive before retrying.
- The local app or site has no mandatory sign-in. Manual upload to official Drive is always available.

Primary docs:
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developers.google.com/workspace/drive/api/guides/manage-uploads

Testing: mock OAuth and REST endpoints only (no actual credential or Google account uploaded); real OAuth authorization and upload require a configured and authorized OAuth registration.
