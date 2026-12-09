const album = window.scrapbook;
const viewer = document.querySelector('dialog');
const enlarged = viewer.querySelector('img');
const cover = document.querySelector('.print img');
if (album.photos.length) cover.src = album.photos[0].src;
else document.querySelector('.cover').hidden = true;
for (const item of album.photos) {
  const card = document.createElement('button');
  const photo = document.createElement('img');
  const caption = document.createElement('span');
  photo.loading = 'lazy';
  photo.src = item.src;
  photo.alt = caption.textContent = item.title;
  card.append(photo, caption);
  card.onclick = () => { enlarged.src = item.src; enlarged.alt = item.title; viewer.showModal(); };
  document.querySelector('.gallery').append(card);
}
viewer.querySelector('button').onclick = () => viewer.close();
const music = document.querySelector('.music');
const audio = music.querySelector('audio');
const toggle = music.querySelector('button');
const films = [];
let wantsMusic = false;
function playMusic() {
  audio.play().catch(() => {
    if (films.some(v => !v.paused) || !wantsMusic) return;
    wantsMusic = false;
    toggle.textContent = '♫ Play music';
    music.querySelector('span').textContent = 'Tap to retry playback.';
  });
}
if (album.music) {
  music.hidden = false;
  audio.src = album.music.src;
  audio.volume = 0.35;
  music.querySelector('span').textContent = album.music.title;
  toggle.onclick = () => {
    wantsMusic = !wantsMusic;
    toggle.textContent = wantsMusic ? 'Pause music' : '♫ Play music';
    if (wantsMusic) {
      films.forEach(v => v.pause());
      playMusic();
    } else audio.pause();
  };
}
for (const item of album.videos) {
  const figure = document.createElement('figure');
  const video = document.createElement('video');
  const caption = document.createElement('figcaption');
  video.controls = video.playsInline = true;
  video.preload = 'none';
  video.src = item.src;
  caption.textContent = item.title;
  films.push(video);
  video.onplay = () => { audio.pause(); films.forEach(v => { if (v !== video) v.pause(); }); };
  video.onpause = () => { if (wantsMusic && films.every(v => v.paused)) playMusic(); };
  figure.append(video, caption);
  document.querySelector('.films').append(figure);
}
