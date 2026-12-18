const https = require('https');
const fs = require('fs').promises;
const path = require('path');

const API_URL = 'https://jsonplaceholder.typicode.com/posts';
const POSTS_FILE = path.join(__dirname, 'posts.json');

function fetchPosts() {
  return new Promise((resolve, reject) => {
    const request = https.get(API_URL, response => {
      if (response.statusCode !== 200) {
        response.resume();
        return reject(new Error('JSONPlaceholder a répondu HTTP ' + response.statusCode));
      }

      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { body += chunk; });
      response.on('error', reject);
      response.on('aborted', () => reject(new Error('Téléchargement interrompu.')));
      response.on('end', () => {
        try {
          const posts = JSON.parse(body);
          if (!Array.isArray(posts) || !posts.length ||
              !posts.every(p => Number.isInteger(p.id) && Number.isInteger(p.userId) &&
                typeof p.title === 'string' && typeof p.body === 'string')) {
            throw new Error('Format de données inattendu.');
          }
          resolve(posts);
        } catch (err) {
          reject(err);
        }
      });
    });
    request.setTimeout(15000, () => request.destroy(new Error('Délai dépassé.')));
    request.on('error', reject);
  });
}

async function savePosts(posts) {
  // On ne remplace le catalogue qu'après un téléchargement et une écriture complets.
  const temp = POSTS_FILE + '.seed.tmp';
  await fs.writeFile(temp, JSON.stringify(posts, null, 2) + '\n', 'utf8');
  await fs.rename(temp, POSTS_FILE);
  console.log(posts.length + ' posts enregistrés dans posts.json.');
}

fetchPosts().then(savePosts).catch(err => {
  console.error('Import impossible. ' + err.message);
  process.exitCode = 1;
});
