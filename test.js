const assert = require('assert').strict;
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Les tests utilisent un fichier temporaire et un port libre.
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-posts-'));
const file = path.join(directory, 'posts.json');
process.env.POSTS_FILE = file;
fs.writeFileSync(file, '[]');
const server = require('./server');

function request(method, route, expected, data) {
  const options = {
    hostname: '127.0.0.1', port: server.address().port, method, path: route,
    headers: { 'Content-Type': 'application/json' }
  };
  return new Promise((resolve, reject) => {
    const req = http.request(options, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try {
          assert.equal(res.statusCode, expected, method + ' ' + route + ' ' + body.slice(0, 120));
          resolve(body && route !== '/' ? JSON.parse(body) : body);
        } catch (err) { reject(err); }
      });
    });
    req.on('error', reject);
    req.end(typeof data === 'string' ? data : JSON.stringify(data));
  });
}

async function run() {
  const base = '/api/posts';
  const post = { userId: 3, title: 'Premier essai', body: 'Un café à Rabat.' };
  assert.deepEqual(await request('GET', base, 200), []);

  const created = await request('POST', base, 201, { ...post, id: 99 });
  assert.deepEqual(created, { ...post, id: 1 });
  assert.deepEqual(await request('GET', base + '/1', 200), created);
  assert.deepEqual(await request('GET', base, 200), [created]);
  console.log('OK — création et lecture');

  const edited = await request('PUT', base + '/1', 200, { ...post, id: 75, title: 'Après correction' });
  assert.equal(edited.id, 1);
  assert.equal(edited.title, 'Après correction');
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), [edited]);
  assert.deepEqual(await request('DELETE', base + '/1', 200), edited);
  assert.deepEqual(await request('GET', base, 200), []);
  console.log('OK — modification, persistance et suppression');

  await request('GET', base + '/1', 404);
  await request('PUT', base + '/1', 404, post);
  await request('DELETE', base + '/1', 404);
  await request('POST', base, 400, '{');
  await request('POST', base, 400, { ...post, title: '  ' });
  await request('GET', base + '/abc', 400);
  await request('DELETE', base, 405);
  await request('OPTIONS', base, 204);
  console.log('OK — validation, routes et prérequête CORS');

  const two = await Promise.all([request('POST', base, 201, post), request('POST', base, 201, post)]);
  assert.notEqual(two[0].id, two[1].id);
  assert.equal((await request('GET', base, 200)).length, 2);
  console.log('OK — deux créations simultanées');

  const html = await request('GET', '/', 200);
  assert.ok(html.includes('<html lang="fr">'));
  console.log('OK — page du client web');
}

server.listen(0, '127.0.0.1', () => {
  run().catch(err => {
    console.error(err);
    process.exitCode = 1;
  }).finally(() => {
    server.close();
    fs.unlinkSync(file);
    fs.rmdirSync(directory);
  });
});
