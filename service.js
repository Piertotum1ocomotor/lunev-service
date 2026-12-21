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
  if (!event.target.closest('.hot,.bubble,.scanner')) showInfo(-1);
});
matchMedia('(max-width:940px)').addEventListener('change', () => menu(false));

const scene = one('.scene');
const dots = all('.hot');
const bubbles = all('.bubble');
let active = -1;
let scanTimer;
function showInfo(index) {
  clearTimeout(scanTimer);
  active = index;
  dots.forEach((dot,i) => {
    dot.setAttribute('aria-expanded',String(i===index));
    bubbles[i].hidden = i!==index;
  });
}
function closeInfo() {
  if (active >= 0) dots[active].focus({preventScroll:true});
  showInfo(-1);
}
dots.forEach((dot,i) => {
  dot.onclick = () => showInfo(active===i ? -1 : i);
  one('.close',bubbles[i]).onclick = closeInfo;
});
document.addEventListener('keydown', event => {
  if(event.key==='Escape') {
    if(header.classList.contains('expanded')) toggle.focus();
    menu(false);
    closeInfo();
  }
});
function scan(manual) {
  showInfo(-1);
  scene.classList.remove('scanning');
  if (!reduceMotion.matches) {
    void scene.offsetWidth;
    scene.classList.add('scanning');
  }
  if(manual) {
    const index = Number(one('.scanner').dataset.next || 0);
    one('.scanner').dataset.next = String((index+1)%dots.length);
    scanTimer = setTimeout(() => showInfo(index),reduceMotion.matches ? 0 : 660);
  }
}
one('.scanner').onclick = () => scan(true);
scan(false);

// Keep hotspots on the same components when the photo is cropped.
function alignDots() {
  const w = scene.clientWidth, h = scene.clientHeight;
  const iw = Math.max(w, h*1.5), ih = iw/1.5;
  [[.264,.421],[.459,.626],[.862,.584]].forEach(([x,y],i) => {
    dots[i].style.left = (x*iw-(iw-w)*.68)+'px';
    dots[i].style.top = (y*ih-(ih-h)*.5)+'px';
  });
}
if ('ResizeObserver' in window) new ResizeObserver(alignDots).observe(scene);
else window.addEventListener('resize',alignDots);
alignDots();

const selectors = all('.pick');
const machines = all('.machine');
const belt = one('.pickers');
let current = 0;
let frame;
function position(machine,value) {
  const lift = one('.lift',machine), bar = one('.bar',machine);
  const arm = one('.arm',machine), charge = one('.charge',machine);
  if(lift) lift.setAttribute('transform','translate(0 '+(28-value*1.39)+')');
  if(bar) bar.setAttribute('transform','translate(0 '+(0-value*.39)+')');
  if(arm) arm.setAttribute('transform','rotate(' + (-value*.34) + ' 86 117)');
  if(charge) charge.setAttribute('d','M113 116h'+value*.70);
}
function demonstrate(index) {
  cancelAnimationFrame(frame);
  const machine = machines[index];
  const control = one('input',machine);
  const target = Number(control.value);
  const start = performance.now();
  function draw(now) {
    const t = reduceMotion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/1050));
    position(machine, target * (1-Math.pow(1-t,3)));
    if(t<1) frame = requestAnimationFrame(draw);
  }
  draw(start);
}
function pick(index, scroll=true) {
  current = index;
  selectors.forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i === index));
    machines[i].hidden = index !== i;
  });
  const button = selectors[index];
  if(scroll && belt.scrollWidth > belt.clientWidth) {
    const delta = button.getBoundingClientRect().left - belt.getBoundingClientRect().left;
    belt.scrollBy({left:delta + (button.offsetWidth-belt.clientWidth)/2,behavior:reduceMotion.matches?'instant':'smooth'});
  }
  if(scroll) demonstrate(index);
}
selectors.forEach((button,i) => {
  button.onclick = () => pick(i);
  one('input',machines[i]).oninput = event => {
    cancelAnimationFrame(frame);
    position(machines[i],Number(event.target.value));
  };
});
pick(0,false);
position(machines[0],60);
let touch;
const pictures = one('.machines');
pictures.addEventListener('touchstart', event => {
  touch = event.target.closest('label') ? null : event.touches[0];
},{passive:true});
pictures.addEventListener('touchend', event => {
  if(!touch) return;
  const dx = event.changedTouches[0].clientX - touch.clientX;
  const dy = event.changedTouches[0].clientY - touch.clientY;
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) pick((current+machines.length-Math.sign(dx))%machines.length);
  touch = null;
},{passive:true});

const road = one('.road');
const stops = all('button',road);
function drive(index) {
  road.style.setProperty('--progress',index*100/(stops.length-1)+'%');
  stops.forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
  one('.destination span').textContent = stops[index].textContent;
}
stops.forEach((button,i)=>button.onclick = ()=>drive(i));
function arrows(items) {
  items.forEach((item,i)=>item.addEventListener('keydown',e=>{
    const delta = {ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(!delta) return;
    e.preventDefault();
    const next = items[(i+items.length+delta)%items.length];
    next.focus({preventScroll:true});
    next.click();
  }));
}
arrows(selectors);
arrows(stops);

if('IntersectionObserver' in window && !reduceMotion.matches) {
  const reveal = new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting) {
      const element = entry.target;
      reveal.unobserve(element);
      if(element === pictures) demonstrate(current);
      else if(element === road && stops[4].getAttribute('aria-pressed')==='true') drive(4);
      else element.classList.add('reveal');
    }
  },{rootMargin:'0px 0px -6% 0px'});
  road.style.setProperty('--progress','0%');
  [pictures,road,...all('.section h2,.service-grid article,.steps article,.price,.checklist ul')].forEach(element=>reveal.observe(element));
}
