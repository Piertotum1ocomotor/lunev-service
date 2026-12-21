'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = one('.menu-toggle');
const header = one('.header');
function menu(open) {
  header.classList.toggle('expanded', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => menu(!header.classList.contains('expanded'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
matchMedia('(max-width:940px)').addEventListener('change', () => menu(false));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('expanded')) {
    menu(false);
    toggle.focus();
  }
});

const tasks = all('.tasks input');
function progress() {
  const count = tasks.filter(task => task.checked).length;
  one('.meter progress').value = count;
  one('.meter output').textContent = count + ' из ' + tasks.length;
}
if (tasks.length) {
  tasks.forEach(task => task.addEventListener('change', progress));
  window.addEventListener('pageshow', progress);
  progress();
}
