// Ambient scene motion and card hover states. The city itself is painted once in city.js.
window.CyberMotion = (() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const cyan = '#38fff0', pink = '#ff49c6';
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const random = (min, max) => min + Math.random() * (max - min);
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let reduced, city, panorama, enabled = false;
  let view, frame = 0, lastFrame = 0;
  let activeCard;
  const pointer = { x: 0, y: 0, moved: false, present: false };
  const glowTargets = '.module-card,.ctf-card,.tool-card,.stat-card,.badge-card,.course-route > li';

  function sizeCanvas(canvas, width, height, maxRatio) {
    // Bound the backing store on high-DPI and ultra-wide displays.
    const ratio = Math.min(devicePixelRatio || 1, maxRatio, Math.sqrt(3900000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function glow(ctx, x, y, radius, color, power) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, color);
    fill.addColorStop(1, color + '00');
    ctx.globalAlpha = power;
    ctx.fillStyle = fill;
    ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
  }

  function stroke(ctx, fromX, fromY, toX, toY, color, width, opacity) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();
  }

  // A stepped sprite, its running lights and turbine plumes are separate.
  function skyCab(ctx, x, y, scale, t) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, Math.abs(scale));
    const fade = scale>0 ? clamp((1490-x)/110,0,1) :
      clamp(Math.min(1700-x,x-660)/90,0,1);
    const thrust = 83 + 12 * Math.sin(t * 26);
    const plume = ctx.createLinearGradient(-thrust, 0, -13, 0);
    plume.addColorStop(0, '#fc128600');
    plume.addColorStop(.68, pink);
    plume.addColorStop(1, '#ffedf7');
    stroke(ctx,-thrust,2,-15,2,plume,2.7,.96*fade);
    stroke(ctx,-thrust+26,6,-18,6,plume,1,.86*fade);
    glow(ctx,-20,3,24,pink,.9*fade);
    glow(ctx,21,3,21,cyan,.68*fade);
    ctx.globalAlpha = fade;
    function block(x,y,w,h,c) {
      ctx.fillStyle = c;
      ctx.fillRect(x,y,w,h);
    }
    block(-23,-3,38,10,'#090929');
    block(-14,-7,21,13,'#0c103d');
    block(-9,-10,11,4,'#141349');
    block(9,-2,15,7,'#050927');
    block(-14,6,30,2,'#151152');
    block(-10,-10,13,1,'#ff89d7');
    block(-21,-3,22,2,'#514395');
    block(5,-5,5,3,'#67ecff');
    block(-3,-7,9,4,'#388afe');
    block(-11,-7,6,4,'#8b72ef');
    block(11,-2,8,1,'#9a90ff');
    block(-24,0,6,4,pink);
    block(-25,1,5,2,'#ffffff');
    block(16,0,9,2,'#ecffff');
    block(19,2,6,1,cyan);
    block(-13,7,10,1,cyan);
    block(7,7,9,1,cyan);
    block(-4,-12,4,2,Math.sin(t*4) > 0 ? pink : '#a459d1');
    const beam = ctx.createLinearGradient(20,0,83,0);
    beam.addColorStop(0,'#80fbffa5');
    beam.addColorStop(1,'#6bcfff00');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(23,0); ctx.lineTo(83,1); ctx.lineTo(83,12); ctx.lineTo(23,3); ctx.fill();
    ctx.restore();
  }

  // Follow the existing two bends of the elevated railway, one light per carriage.
  const track = [[1418,417],[1378,431],[1260,461],[1193,482],[1184,493],[1187,502],[1207,513],[1321,547]];
  const lengths = [0];
  for (let i=1; i<track.length; i++) {
    lengths.push(lengths[i-1] + Math.hypot(track[i][0]-track[i-1][0],track[i][1]-track[i-1][1]));
  }
  function train(ctx, distance, direction, color) {
    for (let j=0; j<13; j++) {
      const d = distance - j * direction * 5;
      if (d < 0 || d > lengths[lengths.length-1]) continue;
      const i = lengths.findIndex(n => n >= d) || 1;
      const m = (d-lengths[i-1]) / (lengths[i]-lengths[i-1]);
      const x = track[i-1][0]*(1-m)+track[i][0]*m;
      const y = track[i-1][1]*(1-m)+track[i][1]*m+(direction>0?-2:2);
      if (!j) glow(ctx,x,y,23,color,.96);
      ctx.globalAlpha = 1 - j/16;
      ctx.fillStyle = j < 3 ? '#ffffff' : color;
      ctx.fillRect(x-2,y-2,4.5,3.6);
    }
  }

  function skyline(ctx,t) {
    const farX = 1700 - (t*70 + 115) % 1040;
    skyCab(ctx,farX,67+13*Math.sin(t*.65),-.72,t);
    const nearX = 490 + (t*113 + 385) % 1000;
    const scale = 1.54 - (nearX-490)/1350;
    skyCab(ctx,nearX,225-(nearX-490)*.11 + Math.sin(t*1.8)*6,scale,t);
    train(ctx,(t*142)%660,1,cyan);
    train(ctx,494-(t*119+240)%710,-1,pink);
    // Tower beacons, shop signs, and reflected light on the rain-soaked roof.
    for (const [x,y,col] of [[1185,37,pink],[1014,164,pink],[1103,133,pink],[1900,183,pink],[2049,451,pink],[1005,386,cyan],[1157,195,cyan],[1090,464,pink]]) {
      const power = .5 + .5*Math.cos(t*3.1+x);
      glow(ctx,x,y,y>300?46:14,col,power*.64);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = power;
      ctx.fillRect(x-1.5,y-1.5,3,3);
    }
    for (let i=0; i<10; i++) {
      const h = (7 + 27 * Math.pow((1+Math.sin(t*4+i*1.2))*.5,2)) * (1-Math.abs(i-4.5)/8);
      stroke(ctx,1937+i*5,352-h,1937+i*5,352+h,'#fff7ff',2.8,.8);
    }
    // Animate the terminal cursor on the jacket, not the foreground typography.
    const blink = Math.sin(t*3.75);
    ctx.globalAlpha = blink < -.35 ? .99 : 0;
    ctx.fillStyle = '#090d20';
    ctx.fillRect(1683,536,52,14);
    glow(ctx,1655,517,85,cyan,.09);
    if (blink >= -.35) glow(ctx,1708,543,45,cyan,.29);
    stroke(ctx,1600,459+(t*47)%120,1761,459+(t*47)%120,cyan,1.5,.22);
    for (let i=0; i<7; i++) {
      const phase = (t*1.2+i*.376)%1;
      ctx.globalAlpha = (1-phase)*.73;
      ctx.strokeStyle = i%2 ? cyan : pink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(i===0?2035:1114+i*31,625+(i*29)%36,phase*21,phase*3.8,0,0,TAU);
      ctx.stroke();
    }
  }

  // Start only when home is first visited. Render the static scene off the
  // main thread, then release the worker and keep the pixels across resizes.
  function paintCity() {
    const art = document.getElementById('city-art');
    if (!art || art.dataset.painted) return;
    const ctx = art.getContext('2d', {alpha: false});
    if (!ctx) return;
    art.dataset.painted = 'pending';
    function ready() {
      art.dataset.painted = 'true';
      schedule();
    }
    // Local file previews and browsers without worker canvas support use
    // the same painter directly. A failed download can retry on the next visit.
    function fallback() {
      const script = document.createElement('script');
      script.src = 'city.js';
      script.onload = () => {
        window.paintNightCity(art);
        ready();
      };
      script.onerror = () => { delete art.dataset.painted; };
      document.head.append(script);
    }
    if (location.protocol === 'file:' || !window.Worker || !window.OffscreenCanvas ||
        !OffscreenCanvas.prototype.transferToImageBitmap) return fallback();
    let worker;
    try {
      worker = new Worker('city.js');
    } catch {
      return fallback();
    }
    worker.onerror = event => {
      event.preventDefault();
      worker.terminate();
      fallback();
    };
    worker.onmessage = ({data}) => {
      worker.terminate();
      ctx.drawImage(data,0,0);
      data.close();
      ready();
    };
    worker.postMessage([art.width,art.height]);
  }

  function createCity() {
    const canvas = document.getElementById('city-rain');
    const layer = canvas.parentElement;
    const art = document.getElementById('city-art');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, zoom = 1, left = 0, visible = false;
    let t = 0, last = 0, pan = 0, yPan = 0;
    let rain = [];
    function resize() {
      if (!enabled || !layer.clientWidth) return;
      w = layer.clientWidth;
      h = layer.clientHeight;
      sizeCanvas(canvas,w,h,1.25);
      // Match the CSS cover crop of the illustration on every aspect ratio.
      zoom = Math.max(w/art.width, h/art.height);
      const anchor = parseFloat(getComputedStyle(layer).getPropertyValue('--sky-anchor'));
      left = (w-art.width*zoom) * anchor;
      rain = Array.from({length: Math.min(530,Math.ceil(w*h/1930))}, () => ({
        x: random(0,w), y: random(-20,h), depth: Math.pow(Math.random(),2), phase: random(0,TAU)
      }));
    }
    function drawRain(dt) {
      const gust = Math.sin(t*.5)*.05 - .075;
      for (const drop of rain) {
        const d = drop.depth, length = 4 + 18*d;
        const speed = 90 + d*301;
        drop.y += speed*dt;
        drop.x += speed*dt*gust;
        if (drop.y>h+24) { drop.y=-24; drop.x=random(0,w); }
        if (drop.x < -12) drop.x = w+12;
        if (drop.x > w+12) drop.x = -12;
        const shimmer = .68 + .32*Math.sin(t*3.1+drop.phase);
        stroke(ctx,drop.x,drop.y,drop.x+length*gust,drop.y+length,
          drop.phase<1.1 ? '#cb8fff' : '#91e4ff', .75+.62*d, (.16+d*.33)*shimmer);
      }
    }
    function draw(now) {
      if (!visible || view!=='home' || !w || art.dataset.painted!=='true') return false;
      if (now-last < 1000/32) return true;
      const dt = Math.min((now-last)/1000, .065);
      last = now;
      t += dt;
      const targetX = pointer.present && w>680 ? (pointer.x/innerWidth-.5)*-16 : 0;
      const targetY = Math.min(scrollY*.19, h*.19);
      pan += (targetX-pan)*Math.min(1,dt*6);
      yPan += (targetY-yPan)*Math.min(1,dt*11);
      yPan = clamp(yPan,0,Math.max(0,scrollY));
      const offset = 'translate3d('+Math.round(pan)+'px, '+Math.round(yPan)+'px, 0px)';
      if (layer.style.transform !== offset) layer.style.transform = offset;
      ctx.clearRect(0,0,w,h);
      ctx.save();
      ctx.translate(left,0);
      ctx.scale(zoom,zoom);
      skyline(ctx,t);
      ctx.restore();
      ctx.save();
      drawRain(dt);
      ctx.restore();
      return true;
    }
    function sync() {
      if (!enabled) {
        layer.style.transform = '';
        canvas.width = 0;
        w = last = pan = yPan = 0;
      } else {
        resize();
        schedule();
      }
    }
    new ResizeObserver(resize).observe(layer);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      layer.closest('.hero').classList.toggle('in-frame', visible);
      if (visible) { last = 0; schedule(); }
    }).observe(layer);
    return { sync, draw, resize };
  }

  // The secondary headers share one small backing store. In reduced-motion
  // mode keep a static rendering of the scene instead of an empty banner.
  function createPanorama() {
    const canvas = document.createElement('canvas');
    canvas.className = 'scene-art';
    canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const stars = Array.from({length: 80}, () => [Math.random(),Math.random(),random(.4,1.25)]);
    let w=0, h=0, t=0, last=0, visible=false, offset=0, active=false;
    function ring(x,y,r,color,alpha) {
      ctx.globalAlpha=alpha;
      ctx.strokeStyle=color;
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.arc(x,y,r,0,TAU);
      ctx.stroke();
    }
    function sunset(x,y,r) {
      glow(ctx,x,y,r*3.7,'#f00693',.58);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x,y,r,0,TAU);
      ctx.clip();
      const sun=ctx.createLinearGradient(x,y-r,x,y+r);
      sun.addColorStop(0,'#fff499');
      sun.addColorStop(.4,'#ff6c7d');
      sun.addColorStop(.85,'#fa18ac');
      sun.addColorStop(1,'#8d14fc');
      ctx.globalAlpha=1;
      ctx.fillStyle=sun;
      ctx.fillRect(x-r,y-r,r*2,r*.81);
      for (let i=0; i<9; i++) ctx.fillRect(x-r,y-r*.19+r*.14*i,r*2,r*(.125-.011*i));
      ctx.restore();
      // Project the lines from the valley to the viewer, depth sorted.
      const cols=48, rows=17;
      let prev;
      const width=Math.max(w*.8,490);
      for (let row=0;row<=rows;row++) {
        const phase=(row+(t*1.85)%1)/rows;
        const z=phase*phase;
        const pts=[];
        for (let j=-cols/2;j<=cols/2;j++) {
          const k=j/cols*(1+z*.58);
          const signal=1.1 + .5*Math.sin(k*38+z*4+t*.4) + .22*Math.sin(k*89+z*5-t*.6);
          const peak=clamp(Math.abs(k)*6.5,0,1)*signal;
          const py=.69+z*.62-(.35-z*.29)*peak;
          pts.push([x+k*width,h*py]);
        }
        const c=row<5 ? '#ff51c5' : row<10 ? '#9c43fc' : '#478bff';
        ctx.lineWidth=.8;
        ctx.globalAlpha=1;
        ctx.fillStyle='#0b0628';
        ctx.strokeStyle=c;
        ctx.beginPath();
        for (const [px,py] of pts) ctx.lineTo(px,py);
        ctx.lineTo(pts[cols][0],h+1);
        ctx.lineTo(pts[0][0],h+1);
        ctx.fill();
        ctx.globalAlpha=.36+phase*.53;
        ctx.stroke();
        if (prev) {
          ctx.beginPath();
          for (let j=0;j<=cols;j++) {
            ctx.moveTo(...prev[j]);
            ctx.lineTo(...pts[j]);
          }
          ctx.stroke();
        }
        prev=pts;
      }
    }
    function orbits(x,y,r) {
      const radius=r*.83;
      glow(ctx,x,y,r*3.5,'#5c34ff',.67);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.27);
      for (let i=0;i<4;i++) {
        const a=radius*(1.56+i*.83), b=radius*(.37+i*.18);
        ctx.beginPath();
        ctx.ellipse(0,0,a,b,0,0,TAU);
        ctx.strokeStyle=i%2?cyan:'#df6fff';
        ctx.globalAlpha=.65-i*.1;
        ctx.lineWidth=1;
        ctx.stroke();
        const u=t*(.6-i*.094)+i*1.8;
        const dx=a*Math.cos(u), dy=b*Math.sin(u);
        glow(ctx,dx,dy,13,cyan,.93);
        ctx.fillStyle='#edffff';
        ctx.globalAlpha=1;
        ctx.fillRect(dx-2,dy-2,4,4);
      }
      ctx.globalAlpha=1;
      const planet=ctx.createRadialGradient(-radius*.33,-radius*.44,0,0,0,radius);
      planet.addColorStop(0,'#80eaff');
      planet.addColorStop(.4,'#8049f4');
      planet.addColorStop(.82,'#27116b');
      planet.addColorStop(1,'#cc61ff');
      ctx.fillStyle=planet;
      ctx.beginPath();
      ctx.arc(0,0,radius,0,TAU);
      ctx.fill();
      ring(0,0,radius,'#cfcbff',1);
      ctx.strokeStyle='#fee2fa';
      ctx.lineWidth=2.6;
      ctx.globalAlpha=.92;
      ctx.beginPath();
      ctx.ellipse(0,0,radius*1.95,radius*.46,0,0,Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    function prism(x,y,r) {
      glow(ctx,x,y,r*3.8,'#005eff',.48);
      ring(x,y,r*1.3,cyan,.36);
      for (let i=0;i<42;i++) {
        const a=i/42*TAU-t*.11, length=i%3===0?1.49:1.42;
        stroke(ctx,x+Math.cos(a)*r*1.36,y+Math.sin(a)*r*1.36,x+Math.cos(a)*r*length,y+Math.sin(a)*r*length,cyan,1,.61);
      }
      for (const side of [-1,1]) {
        for (let i=-2;i<=2;i++) {
          const a=x+side*(r*1.67-3*Math.abs(i)), b=y+i*8;
          const line=x+side*(r*2.32), y2=b+i*h*.077;
          stroke(ctx,a,b,line,y2,cyan,1,.48);
          stroke(ctx,line,y2,x+side*w,y2,cyan,1,.32);
          const dx=line+side*((t*74+Math.abs(i)*97)%350);
          glow(ctx,dx,y2,11,cyan,.8);
          stroke(ctx,dx,y2,dx+side*16,y2,'#c0ffff',1.8,1);
        }
      }
      const vertices=[];
      const a=t*.58+offset*.014, c=Math.cos(a), s=Math.sin(a);
      for (let i=0;i<8;i++) {
        const px=i&1?1:-1, py=i&2?1:-1, pz=i&4?1:-1;
        const depth=pz*c-px*s;
        const scale=r*2.56/(4.7+depth*.6+py*.27);
        vertices.push([x+(px*c+pz*s)*scale,y+(py*.86-depth*.47)*scale]);
      }
      for (let i=0;i<8;i++) {
        for (const step of [1,2,4]) {
          if (!(i&step)) stroke(ctx,...vertices[i],...vertices[i+step],step===2?cyan:'#66b5ff',1.65,.95);
        }
        const [vx,vy]=vertices[i];
        glow(ctx,vx,vy,10,cyan,.83);
        ctx.globalAlpha=1;
        ctx.fillStyle='white';
        ctx.fillRect(vx-1.7,vy-1.7,3.4,3.4);
      }
      glow(ctx,x,y,24,cyan,.83);
      ring(x,y,5,'#ffffff',1);
    }
    function paint() {
      if (!active || !w) return;
      const mobile=w<550;
      const x=w*(mobile ? .82 : .756)+offset;
      ctx.clearRect(0,0,w,h);
      ctx.save();
      for (const [u,v,k] of stars) {
        ctx.globalAlpha=.58+.38*Math.cos(u*50+t*2);
        ctx.fillStyle='#9fcdff';
        ctx.fillRect((u*w+t*3*k)%w,v*h,k,k);
      }
      const r=Math.min(51,h*.33,w*.095);
      if (view==='ctf') sunset(x,h*.457,r);
      if (view==='tools') prism(x,h*.5,r*.92);
      if (view==='progress') orbits(x,h*.5,r);
      ctx.restore();
    }
    function draw(now) {
      if (!visible || !active) return false;
      if (now-last>=1000/28) {
        const dt=Math.min(.08,(now-last)/1000);
        last=now;
        t+=dt;
        const distance=pointer.present && w>550 ? (pointer.x/innerWidth-.5)*32 : 0;
        offset+=(distance-offset)*dt*6;
        paint();
      }
      return true;
    }
    function resize() {
      if (!active || !canvas.clientWidth) return;
      w=canvas.clientWidth;
      h=canvas.clientHeight;
      sizeCanvas(canvas,w,h,1.75);
      paint();
    }
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e])=>{
      visible=e.isIntersecting;
      if (visible) schedule();
    }).observe(canvas);
    function mount(next) {
      active=['ctf','tools','progress'].includes(next);
      if (active) {
        const header=document.querySelector('#view-'+next+' .view-header');
        header.prepend(canvas);
        resize();
      } else {
        canvas.remove();
      }
    }
    return { draw, mount };
  }

  function schedule() {
    if (!frame && enabled && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!enabled || document.hidden) return;
    if (now-lastFrame < 1000/65) return schedule();
    lastFrame = now;
    if (pointer.moved && pointer.present && view!=='hub') {
      // Scrolling can bring another tile under a stationary mouse.
      const card = document.elementFromPoint(pointer.x,pointer.y)?.closest(glowTargets);
      if (activeCard!==card) { clearCard(); activeCard=card; }
    }
    if (pointer.moved && activeCard) {
      const rect = activeCard.getBoundingClientRect();
      const x = pointer.x - rect.left, y = pointer.y - rect.top;
      activeCard.style.setProperty('--pointer-x', x+'px');
      activeCard.style.setProperty('--pointer-y', y+'px');
      activeCard.style.setProperty('--art-x', (x/rect.width-.5)*16+'px');
      activeCard.style.setProperty('--art-y', (y/rect.height-.5)*12+'px');
      activeCard.classList.add('pointer-active');
    }
    const moving = city?.draw(now);
    const movingHeader = panorama?.draw(now);
    pointer.moved = false;
    if (moving || movingHeader) schedule();
  }

  function clearCard() {
    activeCard?.classList.remove('pointer-active');
    activeCard = null;
  }
  function sync() {
    enabled = !reduced() && !document.hidden;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    pointer.moved = false;
    clearCard();
    city?.sync();
    document.documentElement.classList.toggle('motion-live',enabled);
  }
  function enter(next,previous) {
    view = next;
    if (view === 'home') paintCity();
    clearCard();
    if (previous===view) return;
    panorama?.mount(view);
    if (!enabled) return;
    if (previous && view!=='hub') {
      document.getElementById('view-'+view)?.animate(
        [{ opacity: .45, transform: 'translateY(10px)' },{ opacity: 1, transform: 'none' }],
        { duration: 275, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    schedule();
  }
  function onMove(event) {
    if (!enabled || view==='hub' || event.pointerType!=='mouse' || !finePointer.matches) return;
    pointer.x=event.clientX;
    pointer.y=event.clientY;
    pointer.moved = pointer.present = true;
    schedule();
  }

  function init(isReduced) {
    reduced = isReduced;
    if (window.IntersectionObserver && window.ResizeObserver) {
      city = createCity();
      panorama = createPanorama();
    }
    sync();
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('resize', () => city?.resize(), {passive:true});
    document.addEventListener('pointermove',onMove,{passive:true});
    document.addEventListener('pointerout',event=>{ if (!event.relatedTarget) { pointer.present = false; clearCard(); } });
    window.addEventListener('scroll',()=>{
      if (!enabled || !pointer.present || view==='hub') return;
      pointer.moved = true;
      schedule();
    },{passive:true});
  }
  return { init, sync, enter };
})();
