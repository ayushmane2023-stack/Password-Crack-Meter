# PassGuard — Password Crack Meter

A client-side password pattern analyzer and secure password generator. Password analysis and generation run locally in the browser; no password is sent to a server.

## Run locally

1. Install Node.js (LTS).
2. Open a terminal in this project folder.
3. Run `npm install` only if you want to install tooling (the app itself has no dependencies).
4. Run `npm start`.
5. Open `http://localhost:3000`.

Do not open `index.html` directly with `file://`; ES modules and secure browser APIs work reliably through localhost or HTTPS.

## Verify

Run `npm test` to execute the Node.js verification checks.

## Deploy

Upload the project folder to a Git repository and import it into Vercel. The root directory must contain `index.html`, `package.json`, `css/`, and `js/`.

## Important limitations

Crack-time figures are educational estimates based on simplified pattern and guess-rate assumptions. They are not a guarantee of security. Use unique passwords and enable multi-factor authentication. Never enter a password you currently use on a sensitive account into an unfamiliar website.
