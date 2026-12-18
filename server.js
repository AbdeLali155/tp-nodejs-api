const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const postManager = require('./postManager');

const PORT = Number(process.env.PORT || 3000);
const CLIENT = path.join(__dirname, 'client', 'index.html');

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function parseJsonBody(req, callback) {
  let body = '';
  let size = 0;
  req.setEncoding('utf8');
  req.on('data', chunk => {
    size += Buffer.byteLength(chunk);
    if (size <= 65536) body += chunk;
  });
  req.on('error', () => callback('Lecture de la requête impossible.'));
  req.on('end', () => {
    if (size > 65536) return callback('Le corps dépasse 64 Kio.');
    let data;
    try {
      data = JSON.parse(body);
    } catch (error) {
      return callback('JSON invalide.');
    }
    if (!data || !Number.isSafeInteger(data.userId) || data.userId < 1 ||
        typeof data.title !== 'string' || !data.title.trim() ||
        typeof data.body !== 'string' || !data.body.trim()) {
      return callback('Indiquez un userId entier positif, un titre et un contenu.');
    }
    // Le client ne peut pas choisir ou modifier l'identifiant du post.
    callback(null, { userId: data.userId, title: data.title.trim(), body: data.body.trim() });
  });
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch (error) {
    return sendJson(res, 400, { error: 'URL invalide.' });
  }
  const method = req.method;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (method === 'GET' && (pathname === '/' || pathname === '/client/index.html')) {
    return fs.readFile(CLIENT, (err, html) => {
      if (err) return sendJson(res, 500, { error: 'Interface indisponible.' });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
  }

  const route = pathname.match(/^\/api\/posts(?:\/([^/]+))?\/?$/);
  if (!route) return sendJson(res, 404, { error: 'Route introuvable.' });

  const list = route[1] === undefined;
  const id = list ? null : Number(route[1]);
  if (!list && (!/^\d+$/.test(route[1]) || !Number.isSafeInteger(id) || id < 1)) {
    return sendJson(res, 400, { error: 'Identifiant de post invalide.' });
  }

  if (method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  function reply(err, result) {
    if (err) {
      console.error(err.message);
      return sendJson(res, 500, { error: 'Accès aux données impossible.' });
    }
    if (result === null) return sendJson(res, 404, { error: 'Post introuvable.' });
    if (method === 'POST') res.setHeader('Location', '/api/posts/' + result.id);
    sendJson(res, method === 'POST' ? 201 : 200, result);
  }

  if (method === 'GET' && list) return postManager.getAllPosts(reply);
  if (method === 'GET') return postManager.getPost(id, reply);
  if (method === 'DELETE' && !list) return postManager.deletePost(id, reply);

  if ((method === 'POST' && list) || (method === 'PUT' && !list)) {
    return parseJsonBody(req, (error, post) => {
      if (error) return sendJson(res, 400, { error });
      if (method === 'POST') return postManager.insertPost(post, reply);
      postManager.updatePost(id, post, reply);
    });
  }

  res.setHeader('Allow', list ? 'GET, POST, OPTIONS' : 'GET, PUT, DELETE, OPTIONS');
  sendJson(res, 405, { error: 'Méthode non autorisée.' });
});

if (require.main === module) {
  server.listen(PORT, () => console.log('Serveur disponible sur http://localhost:' + PORT));
}

module.exports = server;
