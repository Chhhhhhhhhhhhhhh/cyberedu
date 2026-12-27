// Night City is painted in the artwork's coordinate system. Input effects live
// in viewport coordinates and never intercept native focus, clicks or scrolling.
window.CyberMotion = (() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const cyan = '#38fff0', pink = '#ff49c6', violet = '#bd82ff';
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const random = (min, max) => min + Math.random() * (max - min);
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const colors = { home: cyan, ctf: pink, practice: '#68e4ff', progress: violet, tools: cyan };
  let reduced, city, signals, panorama, enabled = false;
  let view, frame = 0, lastFrame = 0;
  let activeCard, previousScroll = 0;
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

  function skyline(ctx,t,energy) {
    // The moon has a slow mechanical orbit. A second, distant lane crosses it.
    ctx.save();
    ctx.translate(1422,88);
    ctx.rotate(-.22);
    ctx.scale(1,.23);
    for (let i=0; i<2; i++) {
      const start = t * .45 + Math.PI*i;
      ctx.globalAlpha = .6;
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = i ? cyan : '#ffd5ff';
      ctx.beginPath();
      ctx.arc(0,0,142,start-1.4,start);
      ctx.stroke();
      const x = Math.cos(start)*142, y = Math.sin(start)*142;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 1;
      ctx.fillRect(x-3,y-9,6,18);
    }
    ctx.restore();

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
      const h = (7 + 27 * Math.pow((1+Math.sin(t*4+i*1.2))*.5,2) + energy*9) * (1-Math.abs(i-4.5)/8);
      stroke(ctx,1937+i*5,352-h,1937+i*5,352+h,'#fff7ff',2.8,.8);
    }
    // Animate the terminal cursor on the jacket, not the foreground typography.
    const blink = Math.sin(t*3.75);
    ctx.globalAlpha = blink < -.35 ? .99 : 0;
    ctx.fillStyle = '#090d20';
    ctx.fillRect(1683,536,52,14);
    glow(ctx,1655,517,85,cyan,.09+energy*.19);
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

  const hearts = [
    ['01100110','11111111','11111111','11111111','01111110','00111100','00011000'],
    ['0001000','0011100','0011100','1111111','0011100','0011100','0001000'],
    ['1000001','1100011','1111111','1011101','1111111','0111110']
  ];
  function greeting(ctx,t,variant) {
    const art = hearts[variant];
    const color = [pink,cyan,'#ffbd42'][variant];
    const x = 1919 + 8*Math.sin(6*t), y = 449-87*t;
    const size = 6 * Math.min(1,t*10);
    const alpha = Math.min(1, (1-t)*3);
    glow(ctx,x+22,y,62,color,.7*alpha);
    ctx.globalAlpha = alpha;
    for (let j=0; j<art.length; j++) {
      for (let i=0; i<art[j].length; i++) {
        if (art[j][i] === '1') {
          ctx.fillStyle = i===1 && j===1 ? '#ffffff' : color;
          ctx.fillRect(Math.round(x+i*size),Math.round(y+j*size),Math.ceil(size),Math.ceil(size));
        }
      }
    }
  }

  function createCity() {
    const canvas = document.getElementById('city-rain');
    const layer = canvas.parentElement;
    const cat = layer.querySelector('.city-cat');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, zoom = 1, left = 0, visible = false;
    let t = 0, last = 0, wind = 0, pan = 0, yPan = 0, greetingStart = -2, variant = -1;
    let rain = [];
    function resize() {
      if (!enabled || !layer.clientWidth) return;
      w = layer.clientWidth;
      h = layer.clientHeight;
      sizeCanvas(canvas,w,h,1.25);
      zoom = Math.max(w/2098,h/749);
      const anchor = parseFloat(getComputedStyle(layer).getPropertyValue('--sky-anchor'));
      left = (w-2098*zoom) * anchor;
      cat.style.left = (left+zoom*1939)+'px';
      cat.style.top = zoom*557+'px';
      cat.style.width = Math.max(44,zoom*137)+'px';
      cat.style.height = Math.max(44,zoom*171)+'px';
      cat.hidden = !enabled || left+1885*zoom >= w;
      rain = Array.from({length: Math.min(530,Math.ceil(w*h/1930))}, () => ({
        x: random(0,w), y: random(-20,h), depth: Math.pow(Math.random(),2), phase: random(0,TAU)
      }));
    }
    function drawRain(dt) {
      const gust = wind + Math.sin(t*.5)*.07 - .11;
      for (const drop of rain) {
        const d = drop.depth, length = 4 + 18*d;
        const speed = 90 + d*301;
        drop.y += speed*dt*(1+Math.abs(wind)*.55);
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
      if (!visible || view!=='home' || !w) return false;
      if (now-last < 1000/32) return true;
      const dt = Math.min((now-last)/1000, .065);
      last = now;
      t += dt;
      const targetX = pointer.present && w>680 ? (pointer.x/innerWidth-.5)*-16 : 0;
      const targetY = Math.min(scrollY*.19, h*.19);
      pan += (targetX-pan)*Math.min(1,dt*6);
      yPan += (targetY-yPan)*Math.min(1,dt*11);
      yPan = clamp(yPan,0,Math.max(0,scrollY));
      wind *= Math.exp(-dt*3.4);
      const offset = 'translate3d('+Math.round(pan)+'px, '+Math.round(yPan)+'px, 0px)';
      if (layer.style.transform !== offset) layer.style.transform = offset;
      ctx.clearRect(0,0,w,h);
      ctx.save();
      ctx.translate(left,0);
      ctx.scale(zoom,zoom);
      skyline(ctx,t,Math.abs(wind));
      const age = (t-greetingStart)/1.5;
      if (age<1) greeting(ctx,age,variant);
      ctx.restore();
      ctx.save();
      drawRain(dt);
      ctx.restore();
      return true;
    }
    function sync() {
      if (!enabled) {
        layer.style.transform = '';
        cat.hidden = true;
        canvas.width = 0;
        w = last = pan = yPan = wind = 0;
        greetingStart = -2;
      } else {
        resize();
        schedule();
      }
    }
    cat.addEventListener('click', () => {
      greetingStart = t;
      variant = (variant+1) % hearts.length;
      wind = .35;
      schedule();
    });
    new ResizeObserver(resize).observe(layer);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      layer.closest('.hero').classList.toggle('in-frame', visible);
      if (visible) { last = 0; schedule(); }
    }).observe(layer);
    return { sync, draw, resize, gust(amount) {
      if (visible && view==='home') wind = clamp(wind + amount*.48,-.76,.76);
    }};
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
    let power=0;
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
      const r=Math.min(51,h*.33,w*.095)*(1+.08*power);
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
        t+=dt*(1+power*2.7);
        power*=Math.exp(-dt*3);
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
    return { draw, mount, pulse() { power=1; } };
  }

  // Two coordinate systems keep the cursor and screen-edge trails crisp
  // during page scroll, without sampling or copying any page content.
  function createSignals() {
    const canvas = document.getElementById('signal-fx');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0;
    const bursts = [], trail = [], streams = [];
    let wipe = null;
    function resize() {
      if (!enabled || canvas.hidden) return;
      w = innerWidth;
      h = innerHeight;
      sizeCanvas(canvas,w,h,1.5);
    }
    function sync() {
      bursts.length = trail.length = streams.length = 0;
      wipe = null;
      canvas.hidden = true;
      canvas.width = 0;
      w = 0;
    }
    function pulse(x,y,color,quiet) {
      const now = performance.now();
      const strength = quiet ? .4 : (innerWidth<650 ? .78 : 1);
      const count = quiet ? 6 : 17;
      const start = random(0,TAU);
      const sparks = Array.from({length:count}, (_,i) => {
        const a = start+i*TAU/count+random(-.22,.22);
        return { x:Math.cos(a), y:Math.sin(a), reach: random(32,102),
          size: random(1.1,3.8), color: [color,cyan,'#efffff',pink][i%4] };
      });
      if (bursts.length===6) bursts.shift();
      bursts.push({x,y,now,color,strength,start,sparks,duration:quiet?265:560});
      schedule();
    }
    function drawPulse(p,f) {
      const ease = 1-(1-f)**3;
      const radius = 5+52*ease*p.strength;
      const fade = (1-f)**1.5;
      ctx.save();
      ctx.translate(p.x,p.y);
      glow(ctx,0,0,radius,p.color,.38*fade);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(0,0,radius,0,TAU);
      ctx.stroke();
      for (let i=0; i<4; i++) {
        const a = p.start + i*TAU/4 + ease*.9;
        ctx.strokeStyle = i%2 ? '#f1ffff' : p.color;
        ctx.lineWidth = 3*p.strength;
        ctx.beginPath();
        ctx.arc(0,0,radius*.78,a,a+.73);
        ctx.stroke();
      }
      for (const s of p.sparks) {
        const reach = (s.reach*ease+6)*p.strength;
        const tail = reach - 14*p.strength*(1-f);
        const x = s.x*reach, y = s.y*reach+f*f*20*p.strength;
        stroke(ctx,s.x*tail,s.y*tail+f*f*20*p.strength,x,y,s.color,1,fade);
        ctx.globalAlpha = 1-f;
        ctx.fillStyle = s.color;
        ctx.fillRect(x,y,s.size,s.size);
      }
      ctx.restore();
    }
    function move(x,y) {
      const now = performance.now(), prev = trail[trail.length-1];
      if (prev && Math.hypot(x-prev.x,y-prev.y)<3) return;
      trail.push({x,y,now});
      if (trail.length>18) trail.shift();
      schedule();
    }
    function drawTail(now) {
      while (trail.length && now-trail[0].now>175) trail.shift();
      for (let i=0;i<trail.length;i++) {
        const point = trail[i], prev = trail[i-1];
        const fade = 1-(now-point.now)/175;
        if (prev && Math.hypot(point.x-prev.x,point.y-prev.y)<110) {
          stroke(ctx,prev.x,prev.y,point.x,point.y,colors[view] || cyan,1.6,fade*fade*.74);
        }
        if (i%2===0) {
          ctx.fillStyle = i%4 ? violet : cyan;
          ctx.globalAlpha = fade*.73;
          ctx.fillRect(point.x-1,point.y-1,2.8,2.8);
        }
      }
    }

    // Wheel and touch scrolling share a pulse. Coalesce the native scroll
    // event that follows each wheel tick, including on high-rate trackpads.
    function scroll(delta) {
      const now = performance.now();
      const dir = Math.sign(delta), previous = streams[streams.length-1];
      const strength = clamp(Math.abs(delta)/115,.32,1);
      if (previous && now-previous.now < 120 && previous.dir === dir) {
        previous.strength = Math.min(1, previous.strength+.08);
        return;
      }
      if (streams.length===4) streams.shift();
      streams.push({dir,now,strength,offset:random(0,20)});
      city?.gust(dir*strength);
      schedule();
    }
    function drawStream(p,f) {
      const quiet = view==='hub';
      const margin = quiet ? 2 : clamp(w*.023,6,28);
      const alpha = (quiet ? .32 : .85)*p.strength*Math.min(1,f*9,(1-f)*5);
      const head = (h+330)*(1-(1-f)**1.4) - 40;
      for (let side=0;side<2;side++) {
        ctx.save();
        ctx.translate(side?w:0,p.dir>0?0:h);
        ctx.scale(side?-1:1,p.dir);
        const tint = side && !quiet ? (view==='ctf'?cyan:pink) : (colors[view]||cyan);
        const lanes = quiet ? 1 : 3;
        for (let i=0;i<lanes;i++) {
          const tip = head-i*(63+p.offset);
          const x = quiet ? margin : margin*(1-i*.35);
          const reach = 170-i*52;
          const slope = ctx.createLinearGradient(0,tip-reach,0,tip);
          slope.addColorStop(0,tint+'00');
          slope.addColorStop(.8,tint);
          slope.addColorStop(1,'#efffff');
          stroke(ctx,x,tip-reach,x,tip,slope,i===0?2:1,alpha);
          ctx.fillStyle = tint;
          ctx.globalAlpha = alpha;
          ctx.fillRect(x-1,tip,2,6);
          if (!i) glow(ctx,x,tip,quiet?6:19,tint,alpha*.75);
        }
        if (!quiet && w>=670) {
          for (let i=0;i<9;i++) {
            const y = head-i*12;
            stroke(ctx,margin+6,y-3,margin+11,y+2,tint,1.7,alpha*(1-i/9));
          }
        }
        ctx.restore();
      }
    }
    function enter(color) {
      streams.length = trail.length = 0;
      if (!color) { wipe=null; return; }
      wipe = { now:performance.now(),color };
      schedule();
    }
    function drawWipe(f) {
      const color = wipe.color;
      const x = (1-(1-f)**2)*(w+h*.24+150)-50;
      const opacity = Math.sin(f*Math.PI);
      ctx.save();
      ctx.transform(1,0,-.24,1,x,0);
      const fill = ctx.createLinearGradient(-125,0,0,0);
      fill.addColorStop(0,color+'00');
      fill.addColorStop(1,color+'2c');
      ctx.globalAlpha = opacity;
      ctx.fillStyle = fill;
      ctx.fillRect(-125,0,125,h);
      stroke(ctx,0,0,0,h,color,1.3,opacity*.59);
      for (let i=0;i<24;i++) {
        const offset = Math.cos(i*71)*40;
        stroke(ctx,offset,i*h/24,offset,i*h/24+8,color,2,opacity*.6);
      }
      ctx.restore();
    }
    function draw(now) {
      if (!bursts.length && !trail.length && !streams.length && !wipe) {
        if (!canvas.hidden) canvas.hidden = true;
        return false;
      }
      if (canvas.hidden) {
        canvas.hidden = false;
        if (w!==innerWidth || h!==innerHeight) resize();
      }
      ctx.clearRect(0,0,w,h);
      ctx.save();
      if (wipe) {
        const f = Math.max(0,(now-wipe.now)/435);
        if (f<1) drawWipe(f);
        else wipe = null;
      }
      drawTail(now);
      for (let i=streams.length-1; i>=0; i--) {
        const f = Math.max(0,(now-streams[i].now)/620);
        if (f<1) drawStream(streams[i],f);
        else streams.splice(i,1);
      }
      for (let i=bursts.length-1; i>=0; i--) {
        const p = bursts[i], f = Math.max(0,(now-p.now)/p.duration);
        if (f<1) drawPulse(p,f);
        else bursts.splice(i,1);
      }
      ctx.restore();
      if (bursts.length || trail.length || streams.length || wipe) return true;
      canvas.hidden = true;
    }
    return { pulse, move, scroll, enter, draw, resize, sync };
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
    const animating = signals?.draw(now);
    pointer.moved = false;
    if (moving || movingHeader || animating) schedule();
  }

  function clearCard() {
    activeCard?.classList.remove('pointer-active');
    activeCard = null;
  }
  function sync() {
    enabled = !reduced() && !document.hidden;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousScroll = scrollY;
    pointer.moved = false;
    clearCard();
    city?.sync();
    signals?.sync();
    document.documentElement.classList.toggle('motion-live',enabled);
  }
  function enter(next,previous) {
    view = next;
    previousScroll = 0;
    clearCard();
    if (previous===view) return;
    panorama?.mount(view);
    if (!enabled) return;
    signals?.enter(previous && colors[view]);
    if (previous && view!=='hub') {
      document.getElementById('view-'+view)?.animate(
        [{ opacity: .45, transform: 'translateY(10px)' },{ opacity: 1, transform: 'none' }],
        { duration: 275, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    schedule();
  }
  function onMove(event) {
    if (!enabled || view==='hub' || event.pointerType!=='mouse' || !finePointer.matches) return;
    const node = event.target;
    pointer.x=event.clientX;
    pointer.y=event.clientY;
    pointer.moved = pointer.present = true;
    if (!event.buttons && !node.closest('textarea,input,pre,dialog,.CodeMirror,[contenteditable],.ai-chat-panel')) {
      signals?.move(pointer.x,pointer.y);
    }
    schedule();
  }
  function emit(event) {
    const node = event.target;
    if (!enabled || event.button!==0 || !node.closest ||
        node.closest('textarea,input:not([type="checkbox"]):not([type="radio"]),.CodeMirror,[contenteditable],.motion-toggle')) return;
    let x = event.clientX, y = event.clientY;
    if (event.type==='click' && !event.detail) {
      const rect = node.getBoundingClientRect();
      x = rect.x+rect.width/2;
      y = rect.y+rect.height/2;
    }
    const dialog = node.closest('dialog[open]');
    if (dialog) {
      // A modal lives in the browser top layer, above the viewport canvas.
      const echo = document.createElement('i');
      echo.className = 'dialog-echo';
      echo.setAttribute('aria-hidden','true');
      echo.style.left = x+'px';
      echo.style.top = y+'px';
      dialog.append(echo);
      echo.animate([{transform:'scale(.15)',opacity:.96},{transform:'scale(1)',opacity:0}],
        {duration:340,easing:'ease-out'}).finished.then(()=>echo.remove(),()=>echo.remove());
      return;
    }
    const subject = node.closest('.module-card');
    const color = subject ? subject.style.getPropertyValue('--accent') : colors[view];
    signals?.pulse(x,y,color || cyan,view==='hub');
    city?.gust(.42);
    panorama?.pulse();
  }

  function init(isReduced) {
    reduced = isReduced;
    if (window.IntersectionObserver && window.ResizeObserver) {
      city = createCity();
      panorama = createPanorama();
    }
    signals = createSignals();
    sync();
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('resize', () => { city?.resize(); signals?.resize(); },{passive:true});
    document.addEventListener('pointermove',onMove,{passive:true});
    document.addEventListener('pointerout',event=>{ if (!event.relatedTarget) { pointer.present = false; clearCard(); } });
    document.addEventListener('pointerdown',event=>{
      if (event.pointerType!=='touch') emit(event);
    },{capture:true,passive:true});
    document.addEventListener('click',event=>{
      if (!event.detail || event.pointerType==='touch') emit(event);
    },{capture:true,passive:true});
    window.addEventListener('wheel',event=>{
      if (!enabled || event.ctrlKey || !event.deltaY || event.target.closest?.('dialog,textarea,.CodeMirror')) return;
      signals?.scroll(event.deltaY*(event.deltaMode?32:1));
    },{passive:true});
    window.addEventListener('scroll',()=>{
      const delta = scrollY-previousScroll;
      previousScroll=scrollY;
      if (!enabled || !delta) return;
      if (pointer.present) pointer.moved = true;
      signals?.scroll(delta*2);
      schedule();
    },{passive:true});
  }
  return { init, sync, enter };
})();
