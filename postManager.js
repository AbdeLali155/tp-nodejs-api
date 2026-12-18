const fs = require('fs').promises;
const path = require('path');

const POSTS_FILE = process.env.POSTS_FILE || path.join(__dirname, 'posts.json');

async function readPosts() {
  const data = await fs.readFile(POSTS_FILE, 'utf8');
  const posts = JSON.parse(data);
  if (!Array.isArray(posts)) throw new Error('Le fichier doit contenir une liste de posts.');
  return posts;
}

async function savePosts(posts) {
  const temp = POSTS_FILE + '.tmp';
  await fs.writeFile(temp, JSON.stringify(posts, null, 2) + '\n', 'utf8');
  await fs.rename(temp, POSTS_FILE);
}

function getAllPosts(callback) {
  readPosts().then(posts => callback(null, posts), callback);
}

function getPost(id, callback) {
  getAllPosts((err, posts) => {
    if (err) return callback(err);
    const post = posts.find(p => p.id === Number(id));
    callback(null, post || null);
  });
}

// Les écritures s'enchaînent pour ne pas perdre une modification simultanée.
let queue = Promise.resolve();
function modifyPosts(change, callback) {
  const operation = queue.then(async () => {
    const posts = await readPosts();
    const result = change(posts);
    if (result !== null) await savePosts(posts);
    return result;
  });
  queue = operation.catch(() => {}); // Une erreur ne bloque pas les requêtes suivantes.
  operation.then(result => callback(null, result), callback);
}

function insertPost(newPost, callback) {
  modifyPosts(posts => {
    const id = posts.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const post = { ...newPost, id };
    posts.push(post);
    return post;
  }, callback);
}

function updatePost(id, updatedPost, callback) {
  modifyPosts(posts => {
    const index = posts.findIndex(p => p.id === Number(id));
    if (index < 0) return null;
    posts[index] = { ...posts[index], ...updatedPost, id: Number(id) };
    return posts[index];
  }, callback);
}

function deletePost(id, callback) {
  modifyPosts(posts => {
    const index = posts.findIndex(p => p.id === Number(id));
    if (index < 0) return null;
    return posts.splice(index, 1)[0];
  }, callback);
}

module.exports = { getAllPosts, getPost, insertPost, updatePost, deletePost };
