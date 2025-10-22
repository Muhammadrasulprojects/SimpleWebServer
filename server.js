// server.js — serves /time.json and static files from ./public
require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;

const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
};

function safeJoin(base, target) {
    const targetPath = '.' + path.normalize('/' + target);
    return path.join(base, targetPath);
}

function sendError(res, code = 500, msg = 'Server Error...') {
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`${code} ${msg}`);
}

const server = http.createServer((req, res) => {
    const host = req.headers.host || `localhost:${PORT}`;
    let urlObj;
    try {
        urlObj = new URL(req.url, `http://${host}`);
    } catch (e) {
        console.error('Bad URL:', req.url, e);
        return sendError(res, 400, 'Bad Request');
    }

    let pathname = decodeURIComponent(urlObj.pathname || '/');
    console.log(`[${new Date().toISOString()}] ${req.method} ${pathname}`);

    if (pathname === '/time.json') {
        if (req.method !== 'GET') {
            res.writeHead(405, { 'Allow': 'GET' });
            return res.end('Method Not Allowed');
        }
        const body = JSON.stringify({ time: new Date().toISOString() });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        console.log(' -> served /time.json');
        return res.end(body);
    }

    if (pathname === '/') pathname = '/index.html';
    const filePath = safeJoin(PUBLIC_DIR, pathname);
    console.log(' -> trying file:', filePath);

    if (!filePath.startsWith(PUBLIC_DIR)) {
        console.warn('Forbidden attmpt:', filePath);
        return sendError(res, 403, 'Forbidden');
    }

    fs.stat(filePath, (err, stats) => {
        if (err) {
            if (err.code === 'ENOENT') {
                console.warn('File not found:', filePath);
                return sendError(res, 404, 'Not Found');
            }
            console.error('FS error for', filePath, err);
            return sendError(res, 500, 'FS Error');
        }

        if (stats.isDirectory()) {
            const indexFile = path.join(filePath, 'index.html');
            return fs.access(indexFile, fs.constants.R_OK, (e) => {
                if (e) {
                    console.warn('No index in directory:', filePath);
                    return sendError(res, 403, 'Forbidden');
                }
                streamFile(indexFile, res, req);
            });
        }

        streamFile(filePath, res, req);
    });
});

function streamFile(filePath, res) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    res.setHeader('Cache-Control', 'public, max-age=60');
    res.writeHead(200, { 'Content-Type': contentType });

    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => {
        console.error('Stream error for', filePath, err);
        if (!res.headersSent) sendError(res, 500, 'Stream error');
        else res.destroy();
    });
    stream.pipe(res);
}

server.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});

// DONE