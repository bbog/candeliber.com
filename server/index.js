// Starts the server. It only runs from the built dist-server/ folder, next to its
// templates, and uses only Node's built-in modules.
//
// In production, systemd opens the Unix socket and passes it on (socket activation).
// systemd keeps the socket open during a restart, so new connections wait instead of
// failing. Without it, the server listens on 127.0.0.1, for local use.
import { createServer } from 'node:http';
import { Server as NetServer } from 'node:net';
import { Data } from '../js/data.js';
import { createApp } from './app.js';
import { loadTemplates } from './templates.js';

const FIRST_SYSTEMD_FD = 3;
const SHUTDOWN_TIMEOUT_MS = 5000;

const templates = loadTemplates(Data, new URL('../templates/', import.meta.url));
const app = createApp({ data: Data, templates });
const server = createServer({
    headersTimeout: 10_000,
    requestTimeout: 10_000
}, (req, res) => {
    // One request per connection, so shutDown can wait for all of them to end. nginx
    // connects through a local socket, so a new connection each time costs very little.
    res.setHeader('Connection', 'close');
    app(req, res);
});

const { LISTEN_PID, LISTEN_FDS, PORT = '3000' } = process.env;
if (LISTEN_PID === String(process.pid) && LISTEN_FDS === '1') {
    server.listen({ fd: FIRST_SYSTEMD_FD }, () => console.log('Listening on the systemd socket'));
} else {
    server.listen(Number(PORT), '127.0.0.1', () => console.log(`Listening on http://127.0.0.1:${server.address().port}`));
}

// Stops accepting connections, finishes the open ones, then exits on its own.
// Connections that take too long are cut off.
//
// It uses net.Server's close because http.Server's also closes "idle" connections,
// including new ones whose request hasn't arrived yet and ones still sending a
// response. Restarting under load then cuts some requests off.
function shutDown() {
    NetServer.prototype.close.call(server);
    setTimeout(() => server.closeAllConnections(), SHUTDOWN_TIMEOUT_MS).unref();
}

process.once('SIGTERM', shutDown);
process.once('SIGINT', shutDown);
