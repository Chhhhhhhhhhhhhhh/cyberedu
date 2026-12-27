// Rooftop at midnight. All distances are in the 2098 × 749 scene, including
// the anchors shared with the moving lights, trains and rain in motion.js.
'use strict';

if (typeof document === 'undefined') {
  self.onmessage = ({data: [width, height]}) => {
    const canvas = new OffscreenCanvas(width, height);
    paintNightCity(canvas);
    const frame = canvas.transferToImageBitmap();
    self.postMessage(frame, [frame]);
  };
}

function paintNightCity(canvas) {
  const g = canvas.getContext('2d', {alpha: false});
  if (!g) throw new Error('Canvas 2D is unavailable');
  const W = canvas.width, H = canvas.height;
  const ink = '#040a12', black = '#02060b', ice = '#63fbf2', pink = '#b253f4';
  // A stable layout on every load, independent of the animation clock.
  let seed = 84214;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const int = (a, b) => Math.floor(a + rand() * (b - a + 1));
  const pick = list => list[int(0, list.length - 1)];

  function box(color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function gradient(x, y, u, v, stops) {
    const fill = g.createLinearGradient(x, y, u, v);
    for (const [pos, col] of stops) fill.addColorStop(pos, col);
    return fill;
  }
  const vertical = (y, end, stops) => gradient(0, y, 0, end, stops);
  function form(color, path) {
    g.fillStyle = color;
    g.fill(typeof path === 'string' ? new Path2D(path) : path);
  }
  function line(color, weight, path) {
    g.lineWidth = weight;
    g.strokeStyle = color;
    g.stroke(typeof path === 'string' ? new Path2D(path) : path);
  }
  function clip(path, paint) {
    g.save();
    g.clip(typeof path === 'string' ? new Path2D(path) : path);
    paint();
    g.restore();
  }
  function halo(color, x, y, rx, ry, alpha) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = alpha;
    const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color);
    light.addColorStop(.38, color + '85');
    light.addColorStop(1, color + '00');
    box(light, -1, -1, 2, 2);
    g.restore();
  }
  // Broken pixel edges catch the backlight on cloth, hair, pipes and fur.
  function rim(points, color, thickness, scatter = 0) {
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i-2], y = points[i-1];
      const dx = points[i]-x, dy = points[i+1]-y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      for (let j = 0; j <= steps; j++) {
        const px = x + j*dx/steps, py = y + j*dy/steps;
        box(color, px, py, thickness, thickness);
        if (scatter && rand() < .32) {
          box(color, px+int(-scatter,scatter), py+int(-scatter,scatter), int(1,2), int(1,4));
        }
      }
    }
  }
  function mast(x, top, height, color, lit) {
    box(color,x-1,top,2,height);
    box(color,x-2,top+height*.6,4,height*.4);
    if (height > 25) {
      box(color,x-5,top+12,10,2);
      box(color,x-4,top+10,2,7);
    }
    if (lit) {
      box('#d46af2',x-1,top-1,2,3);
      box('#fef4fe',x,top,1,1);
      halo('#ec37d4',x,top,6,7,.56);
    }
  }
  function cloud(x, y, width, height, slope, shade, edge) {
    // Layered, uneven steps with long thin wisps along the lower edge.
    let n = 0;
    for (let i=0; i<width; i+=4) {
      n = n*.89 + (rand()-.5)*.24;
      const t = i/width, k = Math.sin(t*Math.PI);
      const base = Math.floor((y+slope*t+Math.sin(i*.03)*k*3)/3)*3;
      const h = Math.max(1,Math.round((.74+.14*Math.sin(i*.085)+.15*Math.cos(i*.039)+n)*height*k/3))*3;
      box(shade,x+i,base-h,5,h+int(0,2));
      if (rand()>.12) box(edge,x+i,base-h,5,int(1,4));
      if (rand()<.28) box(shade,x+i,base+int(1,5),int(5,28),int(1,3));
    }
  }
  function sky() {
    box(vertical(0,600,[[0,'#081724'],[.15,'#102a3f'],[.3,'#163b51'],[.41,'#227895'],
      [.46,'#34e0ea'],[.48,'#80fcf3'],[.62,'#5dc8f5'],[.82,'#51daf7'],[1,'#62a1dd']]),0,0,W,H);
    halo('#3a5bb5',1440,92,670,220,.28);
    for (let i=0;i<250;i++) {
      const y=int(170,320);
      box(pick(['#0a213c18','#60d7ef27','#1ebae121']),int(0,W),y,int(12,240),int(1,7));
    }
    for (let i=0; i<620; i++) {
      const x=int(250,W), y=int(0,232), k=rand();
      box(k>.88?'#e7f2fd':'#7fd3f38c',x,y, k>.8?2:1,int(1,3));
      if (k>.962) {
        box('#a9eefbbc',x-3,y+1,7,1);
        box('#c0f2fcd0',x,y-4,1,10);
        halo('#50ccf5',x,y,8,10,.24);
      }
    }
    cloud(398,6,593,67,132,'#1f3952','#3e568b');
    cloud(541,81,281,23,88,'#173048','#293b60');
    cloud(790,-25,293,49,89,'#2b4174','#4d57cd');
    cloud(1621,110,455,66,-65,'#253d63','#5050d3');
    cloud(1503,160,284,14,-42,'#1a334a','#4155a0');
    halo('#2d40e3',1421,89,182,160,.74);
    halo('#9590f8',1421,89,101,101,.88);
    // Fine orbital paths disappear into the atmosphere behind the moon.
    g.save();
    g.translate(1421, 97);
    g.rotate(-.28);
    for (const r of [213,252]) {
      g.beginPath();
      g.ellipse(0,0,r,33,0,0,Math.PI*2);
      g.lineWidth = .95;
      const tint = gradient(-r,0,r,0,[[0,'#94edff18'],[.5,'#aff8ffae'],[1,'#b7eaff18']]);
      g.strokeStyle = tint;
      g.stroke();
      g.setLineDash([2,9]);
    }
    g.restore();
    halo('#4fc4ff',1421,90,300,208,.29);
    // Lunar disc with irregular pixel islands of darker rock.
    const moon = new Path2D();
    for (let i=-74; i<=74; i+=2) {
      const dx=2*Math.round(Math.sqrt(75*75-i*i)/2);
      moon.rect(1421-dx,88+i,dx*2,2);
    }
    form('#f5f2fe',moon);
    clip(moon,()=>{
      // Contiguous maria with stepped shores, scattered craters and bright ejecta.
      const seas = [[1391,54,29,20],[1419,33,12,10],[1442,49,13,15],[1463,64,18,13],
        [1443,82,21,14],[1403,79,9,10],[1384,103,17,16],[1398,130,16,10],[1434,122,10,12]];
      for (let y=-68;y<=68;y+=3) {
        for (let x=-68;x<=68;x+=3) {
          if (x*x+y*y>68*68) continue;
          const px=x+1421, py=y+88;
          const rock=seas.some(([u,v,rx,ry])=>((px-u)/rx)**2+((py-v)/ry)**2 < .76+rand()*.53);
          const col=rock ? pick(['#9194e5','#999cf3','#9ba1ef','#acadf5']) :
            pick(['#d0d2fc','#ece7fe','#e5e4fd','#d9d8fd']);
          box(col,px,py,3,3);
        }
      }
      for (let i=0;i<43;i++) {
        const x=int(1358,1487), y=int(23,153), r=int(2,7);
        if ((x-1421)**2+(y-88)**2>63**2) continue;
        box('#7981e672',x-r,y-r,r*2,r*2);
        box('#f6f0fe85',x-r,y-r,r*2,2);
      }
      for (let i=0;i<305;i++) box('#fbfaff98',int(1347,1495),int(16,159),int(1,4),int(1,3));
    });
    cloud(1249,109,176,21,3,'#39498e','#7778e4');
    cloud(1430,98,253,28,-40,'#304682','#7883ef');
    cloud(1241,133,167,17,11,'#2e3d6e','#6168d0');
    cloud(1427,143,184,10,-16,'#364e85','#5c6bd4');
    cloud(1272,170,137,13,0,'#2c3f75','#5d64d4');
    cloud(1603,109,248,32,-32,'#243763','#626ee4');
    for (let i=0;i<155;i++) {
      const x=int(0,W), y=int(0,400);
      box('#79c9ef4c',x,y,1,int(4,33));
    }
  }

  const tiers = [
    { front:'#2d7c94', side:'#2a647e', trim:'#4aa2ba', lamp:.18 },
    { front:'#225d76', side:'#183e55', trim:'#357fa1', lamp:.29 },
    { front:'#143345', side:'#102130', trim:'#2b5371', lamp:.39 },
    { front:'#0b1e2a', side:'#08141f', trim:'#1e3b50', lamp:.37 },
    { front:'#07121b', side:'#060e17', trim:'#112432', lamp:.29 }
  ];
  const windows = ['#99ebfa','#61d8f7','#42f9f7','#d1b2fa','#ea95ee','#fef1bf','#36c3f0','#7ebce0'];
  function block(x, y, width, floor, tier, accent) {
    const {front,side,trim,lamp} = tiers[tier];
    const h = floor-y, ledge = int(2,6);
    const corner = Math.floor(width * (rand()>.5 ? .27 : .72));
    box(side,x,y,width,h);
    box(front,x+1,y+1,corner-1,h);
    box(trim,x+corner,y,1,h);
    box(trim,x,y,width,ledge);
    box(side,x,y+ledge,width,2);
    box(ink,x+int(0,2),y+1,Math.max(1,corner-2),2);
    const step = tier>2 ? int(6,10) : int(4,7);
    const row = int(6,11);
    for (let i=y+8; i<floor-2; i+=row) {
      if (rand()<.23) box(trim+'81',x,i-3,width,2);
      if (rand()<.16) continue;
      const hue = pick(windows);
      for (let j=x+3; j<x+width-3; j+=step) {
        if (rand()>lamp) continue;
        const w = int(1,Math.max(2,step-3)), l = int(1,Math.min(5,row-2));
        const col = rand()<.46 ? hue : pick(windows);
        box(col+pick(['fa','a9','64','db']),j,i,w,l);
        box(col+'30',j-1,i-1,w+2,l+2);
        if (rand()<.17) box('#fbffff',j,i,1,l);
      }
    }
    // Roof machinery, service shafts and antennae break up the window grids.
    if (width>21) {
      const rx=x+int(1,Math.max(1,width-16)), rh=int(3,14);
      box(side,rx,y-rh,int(6,14),rh);
      box(trim,rx+1,y-rh,5,2);
      if (rand()<.56) mast(rx+4,y-rh-int(10,24),24,side,true);
    }
    if (width>36) {
      const hatch=x+int(2,width-8);
      box(ink+'be',hatch,y+4,5,h-4);
      for (let cy=y+7;cy<floor;cy+=13) box(trim,hatch+1,cy,3,4);
      for (let j=0;j<3;j++) box(side,x+int(1,width-5),y-int(2,9),4,9);
    }
    if (accent) {
      const ax=x+width-3;
      box(accent+'c9',ax,y,2,h*.78);
      for (let i=y+5; i<y+h*.76; i+=7) box(accent,x+corner-3,i,2,int(2,6));
      halo(accent,ax,y+h*.35,12,h*.6,.23);
    }
  }
  function district(y, variance, minWidth, maxWidth, end, tier) {
    for (let x=-5;x<W;) {
      const w=int(minWidth,maxWidth);
      const top = y+int(-variance,variance) + Math.round(Math.sin(x*.015)*variance*.4);
      const active = tier<4 && rand()<.26;
      block(x,top,w,end,tier,active ? pick([pink,ice,'#7ea6f4']):null);
      x+=w-int(0,3);
    }
  }
  function mist(y,h,color) {
    box(vertical(y,y+h,[[0,color+'00'],[.52,color+'4c'],[.89,color+'ab'],[1,color+'88']]),0,y,W,h);
    box(vertical(y+h,y+h+30,[[0,color+'88'],[1,color+'00']]),0,y+h,W,30);
    for (let i=0;i<138;i++) {
      const x=int(240,W);
      box(color+'27',x,y+int(h*.35,h),int(18,126),int(3,12));
    }
  }

  function spires() {
    // Lit faces are intentionally asymmetric. The highest mast sits just left of the moon.
    const towers = [
      [914,287,19,15],[948,259,29,40],[992,248,26,18],[1001,192,23,28],[1016,235,20,31],
      [1087,169,22,36],[1103,227,18,31],[1124,168,22,30],[1139,110,22,31],
      [1151,91,37,40],[1175,73,18,36],[1192,133,19,19],[1221,196,16,30],
      [1250,238,22,27],[1329,243,24,22],[1378,275,19,18],
      [1812,253,21,27],[1837,229,22,19],[1862,239,24,19],[1886,220,38,37],
      [1930,263,21,25],[1994,271,28,22]
    ];
    for (const [x,y,w,a] of towers) {
      const left = x<1100;
      block(x,y,w,412,3,left ? '#7a7ff6':pick([ice,'#8077f6','#89c5f6']));
      const mastX=x+Math.floor(w*.59);
      mast(mastX,y-a,a,ink,true);
      box('#c761f1',mastX,y-a+1,1,a);
      box('#adedfb',x+2,y+1,w*.66,2);
      box('#2f4e6f',x+4,y+10,2,388-y);
      for (let j=0;j<7;j++) {
        box(pick(['#6d85f380','#4bfbee8c','#94ddf7c0']),x+int(0,w-2),int(y+8,326),1,int(7,49));
      }
    }
    box('#163145',1146,153,33,163);
    box('#08131e',1153,125,17,189);
    box('#33abca',1147,126,3,185);
    box('#90f3fb',1152,108,1,209);
    box('#978af8',1188,74,2,222);
    box('#6569eb',1204,132,3,194);
    for (let y=110; y<310; y+=6) {
      box(pick(['#43bae2','#3a50a2','#5ffafa','#68fcef66']),1156,y,int(5,11),int(1,4));
      box('#c1cafb',1189,y,1,5);
    }
    for (let i=0;i<65;i++) box(pick([ice,'#7ee6f9','#b6e2fa']),int(1131,1209),int(283,317),int(1,3),int(6,56));
    const arc = 'M1181 193 Q1113 195 1056 214 Q1020 229 1146 230';
    line('#567af265',14,arc);
    line(gradient(1045,0,1168,0,[[0,pink],[.44,'#af9ef9'],[1,'#15f9e6']]),6,arc);
    line('#ecfffd',1.8,arc);
    box('#166b88',1167,199,9,3);
    halo('#38faf0',1162,195,66,14,.81);
    halo('#6a4ef4',1056,220,40,15,.83);
    halo('#3addf6',1171,324,117,64,.65);
    halo('#7660f0',1198,156,15,118,.3);
  }

  function sign(x,y,w,h,base,light) {
    box('#1a2b3b',x-7,y-9,w+14,h+19);
    box('#95a0d6',x-6,y-8,w+13,2);
    box('#070f18',x-5,y-6,w+11,h+13);
    box(light,x-1,y-1,w+2,h+2);
    box(vertical(y,y+h,[[0,base],[1,light]]),x,y,w,h);
    for (let i=y;i<y+h;i+=4) box('#1a234d33',x,i,w,1);
    halo(light,x+w/2,y+h/2,w*.95+7,h*.97,.38);
  }
  function ledPanel(x,y,w,h,color) {
    sign(x,y,w,h,'#304f88',color);
    for (let cy=y+3;cy<y+h-2;cy+=4) {
      for (let cx=x+2;cx<x+w-3;cx+=4) {
        if (rand()<.58) box('#ffffffa6',cx,cy,int(1,4),int(1,4));
      }
    }
  }
  function billboards() {
    ledPanel(993,353,23,118,'#16f8f1');
    halo('#26fae9',1006,408,38,106,.79);
    ledPanel(1248,375,17,37,pink);
    ledPanel(1319,371,34,20,'#ac59f4');
    ledPanel(1856,393,37,17,pink);
    ledPanel(959,520,20,24,'#f354c5');
    sign(1932,301,56,102,'#2d26c3','#ca54f4');
    for (let i=0;i<17;i++) {
      const k=1-Math.abs(i-8)/10;
      const h=int(6,44)*k;
      box('#e1bdfb',1936+3*i,352-h,2,h*2);
      box('#ffffff',1936+3*i,351-h*.7,1,h*1.4);
    }
    // Cherry tree growing on the lower magenta display.
    sign(1049,432,87,71,'#3438c0','#e066f5');
    const trunk = '#121140';
    form(trunk,'M1080 503L1091 498L1094 484L1086 477L1075 472L1087 474L1080 462L1095 477L1099 468L1099 478L1117 467L1110 477L1100 483L1102 497L1111 503Z');
    const blossoms = ['#f3e7fe','#fbfaff','#cfa2f9','#ae6ef6','#bb3bec'];
    for (const [x,y,r] of [[1070,466,14],[1082,453,13],[1092,464,9],[1100,448,12],[1113,454,12],[1121,467,10]]) {
      line(trunk,1.6,'M1096 482 L'+x+' '+y);
      for (let j=0;j<68;j++) {
        const u=int(-r,r),v=int(-r,r);
        if (u*u+v*v <= r*r) box(pick(blossoms),x+u,y+v,int(1,4),int(1,3));
      }
    }
    for (let i=0;i<36;i++) box('#faf9ffba',int(1052,1131),int(437,492),2,1);
    halo('#7238e8',1093,463,94,81,.46);
  }

  function railway() {
    // Two sections of the same viaduct, with a darker underside and light rails.
    for (const [x,y] of [[1279,397],[1344,398],[1247,475],[1312,456],[1386,435],[1203,492],[1275,539]]) {
      box('#1a3348',x,y,8,72);
      box('#3d87a4',x,y+6,2,57);
      box('#4643a5',x+8,y+4,1,60);
    }
    const highway = 'M1265 395 Q1473 400 1405 422 L1206 477 Q1148 498 1211 515 L1323 550';
    line('#30446d',12,highway);
    line('#1e2b45',9,highway);
    line('#6261d1',5,highway);
    line('#aa91f8',2,highway);
    g.save();
    g.translate(0,5);
    line('#0b2534',3,highway);
    line('#56c5f4',1,highway);
    g.translate(0,-10);
    line('#b155f4',1.5,highway);
    g.setLineDash([2,5]);
    line('#f7f5fe',2,highway);
    g.restore();
    halo('#6c36e5',1239,523,109,33,.45);
    halo('#8347ee',1338,441,76,26,.34);
    halo('#74baf5',1194,495,48,39,.4);
  }

  function lowerCity() {
    // Rows continue beneath the track, through the gaps between pillars.
    for (let x=1160;x<1440;) {
      const w=int(16,38);
      block(x,int(463,527),w,632,2);
      x+=w-1;
    }
    for (const [x,y,w] of [[1114,524,51],[1170,536,60],[1221,524,56],[1305,556,53]]) {
      block(x,y,w,631,3);
    }
    halo('#54c1f4',1264,499,168,95,.68);
    halo('#90effb',1245,581,208,44,.66);
  }
  function city() {
    district(298,19,7,23,433,0);
    mist(284,70,'#44b0d1');
    district(317,31,11,31,444,1);
    mist(308,85,'#6abbef');
    spires();
    mist(284,125,'#4fb4db');
    district(359,39,15,43,543,2);
    mist(341,116,'#6dbce1');
    district(411,51,20,52,582,3);
    mist(401,120,'#51a1d3');
    halo('#60def8',1327,354,315,99,.56);
    halo('#62f1f9',1946,477,208,105,.45);
    for (let j=0;j<820;j++) {
      const x=int(770,W), y=int(324,508);
      box(pick(['#c8fdfdcd','#63ccf69c','#b87ff7c4','#90f5fbcf']),x,y,int(1,4),int(1,5));
    }
    mist(472,92,'#62c6ee');
    lowerCity();
    railway();
    for (const [x,y,w] of [[716,414,56],[785,372,64],[840,348,69],[905,349,61],[960,365,42],
      [992,387,42],[1045,439,61],[1111,478,29],[1142,511,40],[1860,413,54],[1917,385,66],[1985,346,38],[2023,402,45]]) {
      block(x,y,w,617,3,rand()>.45?'#4ac2f4':null);
    }
    mist(436,174,'#51a9cc');
    block(869,448,80,661,4,'#4baed8');
    block(959,491,48,662,4);
    block(1039,508,117,664,4);
    halo('#6c8de9',1075,485,93,90,.23);
    halo('#56dbf6',1001,403,61,129,.34);
    billboards();
    for (let i=0;i<31;i++) {
      const x=int(390,1180);
      block(x,int(511,585),int(17,65),H,4);
    }
    for (let i=0;i<36;i++) {
      const x=int(818,1162), y=int(542,618);
      box(pick(['#6fddf8','#e271f6','#adf3fc']),x,y,int(2,9),int(1,5));
    }
    halo('#2dbaf0',1134,608,231,87,.69);
    halo('#3ef9f7',1186,606,124,51,.42);
    halo('#6554f4',1321,576,123,58,.69);
    halo('#8aaeee',1954,567,206,105,.43);

    // Deep, unlit rooftops recede into the space reserved for the title.
    for (const [x,y,w] of [[0,210,117],[94,278,153],[238,240,61],[260,328,188],[456,356,121],[556,242,41],[597,371,125],[690,383,86]]) {
      block(x,y,w,H,4);
      mast(x+w*.7,y-47,51,ink,false);
    }
    for (const [x,y] of [[74,65],[118,181],[578,187],[665,304],[730,471]]) {
      mast(x,y,173,black,false);
      box(ink,x-11,y+58,21,4);
      box(ink,x-6,y+62,3,101);
      box(ink,x+5,y+51,2,112);
    }
    mist(499,221,'#296079');
    box(gradient(0,0,998,0,[[0,'#040e16d6'],[.42,'#05131cd9'],[.7,'#081a2399'],[1,'#071b2300']]),0,0,998,H);
    halo('#1f5569',527,404,421,273,.38);
    halo('#5acdf5',840,648,314,70,.39);
    for (const [x,y,w] of [[0,314,183],[140,288,58],[189,417,138],[306,592,163],[446,477,53],
      [480,596,122],[571,630,62],[618,681,110],[724,707,119]]) {
      box('#050e16',x,y,w,H-y);
      box(ink,x-3,y,w+6,7);
      box(ink,x+8,y-12,9,13);
      mast(x+w*.65,y-33,34,'#050c12',false);
    }
    box(gradient(275,0,913,0,[[0,'#030b128e'],[.56,'#081b234d'],[1,'#0b1e2c00']]),0,0,913,H);
  }

  function roof() {
    const deck = new Path2D('M838 671L968 636L1156 610L1319 596L1767 580H2098V676H838Z');
    box('#03080e',840,673,1260,80);
    for (let i=842;i<W;i+=int(5,18)) {
      box(pick(['#122a38','#18273b','#0a121b','#050c12']),i,676,int(2,8),int(21,78));
      box('#070c12',i,686,16,3);
      box('#346177',i,676,int(1,4),int(1,9));
      if (rand()<.3) box('#1a2a39',i+5,704,3,3);
    }
    clip(deck,()=>{
      box(vertical(582,678,[[0,'#163141'],[.5,'#0a1825'],[1,'#0a151d']]),835,577,1270,100);
      for (let i=0;i<620;i++) {
        box(pick(['#49739a84','#1c3b54','#040910','#0d4556','#1b2c3b']),int(847,W),int(583,673),int(2,49),int(1,4));
      }
      for (const [x,w,col] of [[941,60,ice],[1053,34,'#1af2f7'],[1142,53,'#26f9f4'],[1276,46,pink],
        [1350,73,ice],[1810,33,'#cb35e7'],[1922,47,'#1dc7f3'],[2032,47,pink],[2091,32,'#564ee3']]) {
        halo(col,x,634,w*2,118,.59);
        for (let j=0;j<190;j++) {
          const y=int(580,674);
          const u=x+(rand()-rand())*w*1.42, bright = Math.abs(x-u)<w*.32 && rand()<.4;
          box(bright?'#f5eefe':col+pick(['e8','91','55','45']),u-int(0,6),y,int(2,bright?16:26),int(1,3));
        }
      }
      for (let i=0;i<54;i++) {
        const x=int(935,W), y=int(588,671);
        box('#030e16b5',x,y,int(2,49),int(1,3));
        if (i%3===0) {
          g.beginPath();
          g.ellipse(x,y,int(4,31),int(1,4),-.04,.1,5.7);
          g.strokeStyle = pick(['#56faf99a','#dee7fdc0','#8a67f69c']);
          g.lineWidth = 1;
          g.stroke();
        }
      }
      line('#0610198f',4,'M998 676L1138 609 M1136 677L1225 598 M1920 584L2003 677');
    });
    rim([838,669,975,634,1156,608,1305,596],ice,2,3);
    rim([1240,600,1310,595,1830,582,2096,579],'#bc80f7',3,2);
    for (let i=0;i<160;i++) {
      const x=int(840,W);
      box(pick(['#2dcef4a1','#6ef6fa','#6c78f4','#b383f7']),x,673,int(2,10),int(1,3));
      if (rand()<.26) box('#a7f5fc99',x,674,1,int(3,26));
    }
    // Wet service conduit and the near wall.
    const pipe = 'M963 749 V655 Q966 638 980 638 L1051 627';
    line(black,28,pipe);
    line('#111d28',18,pipe);
    line('#070d16',12,pipe);
    line('#213346',2,pipe);
    rim([951,671,951,649,963,631,974,628,1020,624],ice,2,2);
    for (const y of [660,690,712,736]) {
      box(ink,948,y,31,8);
      box('#1e2f3f',949,y,27,2);
      box('#42a7b3',949,y,4,2);
    }
    box(black,999,614,82,31);
    box('#1d2937',1004,618,69,22);
    box('#060f1a',1007,622,42,16);
    box('#060e18',1053,618,17,24);
    box('#4f83a6',1046,619,4,18);
    rim([1000,617,1044,612,1078,615],ice,2,3);
    box(ink,995,696,70,53);
    box('#131f29',1000,701,58,48);
    box('#050d18',1006,709,48,40);
    box('#1c2e3c',1009,711,40,38);
    box('#111c28',1009,713,39,7);
    mast(2048,451,130,ink,true);
    box('#09111e',2041,453,15,20);
    box('#ea63f5',2044,450,9,5);
    box('#2d2143',2049,475,2,107);
  }

  function cables() {
    box(ink,2070,0,28,581);
    for (let y=0;y<576;y+=22) {
      box('#0b0f1b',2075,y,7,20);
      box('#232851',2071,y,3,21);
      box('#2a2a60',2073,y+17,12,3);
      box('#090c1d',2091,y-12,4,22);
    }
    box('#080c1b',2050,113,49,87);
    box('#2c2c6a',2054,118,34,77);
    box('#a349f3',2055,119,14,75);
    box('#d5bcfb',2055,121,3,68);
    for (let i=0;i<14;i++) box('#4e1788',2059,119+i*5,11,int(1,4));
    halo('#7f3cf2',2061,166,29,95,.33);
    box('#040913',1712,0,386,34);
    box('#161d33',1727,7,369,15);
    box('#040a12',1711,0,387,8);
    for (let i=1734;i<W;i+=43) {
      box('#060c16',i,12,44,5);
      box('#1d1f3a',i+4,17,19,3);
      box('#252257',i+14,32,27,2);
      box(black,i,3,6,34);
    }
    box(black,1708,0,96,16);
    box('#241e38',1716,13,80,2);
    for (const [p,w] of [
      ['M1757 0C1828 144 1978 192 2005 -9',7],
      ['M1887 0C1882 251 2050 206 2079 38',7],
      ['M1923 0Q1933 246 2074 167',3],
      ['M1997 174Q2013 277 2078 255',6],
      ['M2010 -4Q2030 130 2072 89',5],
      ['M1843 28Q1851 126 1913 114',3]
    ]) {
      line('#161d42',w+2,p);
      line(black,w,p);
    }
    box(black,1989,179,17,14);
    box('#1b1e4b',1989,181,14,2);
    box('#10122a',1895,88,9,12);
  }

  function cat() {
    const fur = new Path2D('M1885 629L1884 620L1891 617L1895 593L1895 563L1892 552L1899 533L1884 526L1880 513L1885 497L1887 469L1909 484L1921 483L1941 468L1940 499L1946 513L1944 523L1939 528L1957 542L1973 559L1983 580L1985 606L1980 620L1963 634L1918 638L1900 632Z');
    form('#030912',fur);
    clip(fur,()=>{
      for (let i=0;i<230;i++) box(pick(['#0e1425','#08141f','#0a101a']),int(1885,1985),int(473,625),int(1,3),int(1,9));
      form('#0c1b26','M1898 610L1907 578L1914 568L1907 542L1926 560L1916 575L1910 598L1916 617Z');
      form('#02070c','M1906 634Q1898 577 1943 577Q1978 582 1975 629Z');
      line('#0d1c28',3,'M1904 621Q1894 559 1952 583');
      box('#0e1531',1936,545,2,18);
    });
    const left=[1888,470,1886,494,1881,510,1883,522,1896,531,1899,535,1894,549,1897,581,1893,616,1883,621,1887,632];
    const right=[1918,484,1939,468,1938,496,1944,514,1941,523,1938,526,1956,540,1971,557,1984,581,1986,612];
    rim(left,'#11a2a5',4,3);
    rim(left,ice,2,2);
    rim(right,'#4e1a97',4,4);
    rim(right,'#a658f4',2,2);
    rim([1888,470,1907,484,1916,484],'#7672d4',2,1);
    line('#111927',1.6,'M1888 507L1901 482L1903 501 M1936 490L1932 500');
    const tail = 'M1974 615Q2038 643 1910 634';
    line(black,17,tail);
    line('#0b111d',8,tail);
    rim([1911,629,1962,632,1980,626,1994,623,1994,616,1985,612],'#712876',2,2);
    rim([1936,630,1971,629,1992,623,1989,617],pink,1,1);
    rim([1904,640,1905,630,1910,627,1925,628],'#138c8e',2,2);
    box('#030810',1909,642,75,4);
    halo('#15f9e6',1888,510,17,37,.27);
    halo('#f02dce',1977,563,20,39,.26);
  }

  function weave(path, x, y, w, h, count) {
    clip(path,()=>{
      for (let i=0;i<count;i++) {
        const size=int(1,5);
        box(pick(['#03081060','#050d1873','#2a344560','#6d8bae32','#020a1380']),int(x,x+w),int(y,y+h),size,int(1,5));
      }
    });
  }
  function hood() {
    // Silhouette of the hood and the locks of hair escaping on the left.
    const cloth = 'M1479 368L1483 349L1508 312L1499 301L1501 272L1494 302L1486 272L1470 281L1491 255L1499 230L1480 247L1462 248L1482 239L1495 224L1485 230L1496 213L1473 214L1501 205L1484 195L1512 196L1538 180L1575 164L1612 154L1647 150L1671 159L1699 187L1706 215L1725 248L1736 294L1737 314L1728 324L1754 354L1741 389L1516 389Z';
    form('#050b12',cloth);
    form('#0e1a26','M1504 295L1512 239L1528 208L1567 174L1631 154L1677 169L1694 196L1684 205L1693 233L1654 246L1622 268L1590 273L1563 291L1551 299L1523 309L1512 331L1507 317Z');
    form('#172633','M1517 267L1531 219L1556 194L1597 170L1636 157L1614 177L1617 184L1595 198L1586 229L1567 240L1549 277L1532 293L1552 246L1548 238L1535 261L1522 294Z');
    form('#152331','M1661 166L1684 188L1676 205L1645 230L1606 273L1613 249L1593 261L1613 222L1616 202L1633 189L1644 173Z');
    form('#060b15','M1616 163L1644 155L1666 166L1646 164L1622 179L1613 181L1607 199L1585 224L1595 200Z');
    form('#060d16','M1697 221L1715 254L1726 290L1716 281L1687 255L1645 254L1634 271L1601 277L1572 305L1544 312L1518 341L1490 352L1527 306L1573 287L1618 247L1646 232Z');
    form('#04080e','M1511 341L1556 302L1588 284L1603 268L1598 280L1659 228L1639 258L1601 297L1576 310L1564 308L1541 325L1539 318Z');
    form('#141c2a','M1482 365L1490 352L1533 334L1577 305L1611 282L1640 280L1667 264L1678 284L1694 293L1715 333L1683 317L1657 309L1667 301L1637 304L1607 319L1584 319L1555 339L1514 357Z');
    form('#0f1624','M1673 180L1695 200L1720 262L1712 278L1707 249L1690 241L1682 216Z');
    form('#130f29','M1717 246L1732 278L1736 309L1726 322L1715 298L1728 305Z');
    form('#571e80','M1673 277L1691 292L1704 294L1731 323L1717 316L1706 305L1688 299Z');
    form('#04090e','M1481 371L1536 338L1584 316L1641 298L1673 302L1667 310L1701 316L1741 343L1751 363L1680 345L1589 344L1526 361Z');
    form('#111825','M1494 369L1572 340L1628 317L1664 313L1698 322L1716 334L1673 329L1647 336L1571 344Z');
    line('#1d2738',3,'M1537 272L1557 222L1582 191L1622 159 M1649 175L1669 184L1678 204L1693 240 M1604 252L1620 215');
    weave(cloth,1480,152,264,213,1310);
    for (const p of [
      [1487,305,1483,279,1496,241,1516,213,1537,197],[1494,293,1495,258,1514,222,1537,202],
      [1464,276,1478,273,1497,247,1511,226],[1499,311,1500,254,1506,218,1533,189],
      [1484,291,1490,256,1505,230],[1493,238,1503,209,1534,188],[1475,272,1493,262,1508,235]
    ]) {
      rim(p,black,5);
      rim(p,'#0e696d',2);
    }
    rim([1508,312,1507,224,1529,197,1563,171,1608,156,1641,153],'#158386',5,4);
    rim([1511,277,1514,220,1537,187,1587,165,1614,156,1649,151],ice,2,4);
    rim([1493,321,1483,287,1485,265,1499,242],'#14cdcb',1,2);
    rim([1462,248,1470,249,1485,240,1496,227,1516,210],'#40f9f8',2,2);
    rim([1485,197,1494,201,1516,194,1541,181,1569,169,1610,155,1648,149],'#56fbf0',3,5);
    rim([1481,215,1503,206,1535,187,1516,206,1505,225],'#15dedd',3,2);
    rim([1529,217,1546,190,1565,173],'#1ccdd0',2,3);
    rim([1492,303,1491,281,1488,267],'#33f8f2',1,2);
    rim([1507,315,1505,273,1511,248],'#44faf5',1,2);
    rim([1484,373,1479,354,1492,334,1508,312,1518,300],'#43faee',3,2);
    rim([1646,150,1674,161,1698,185,1708,220,1723,247,1739,291,1738,312,1732,321,1750,349,1750,369],'#7a18a5',5,4);
    rim([1645,150,1667,157,1697,184,1706,218,1725,250,1740,292,1740,307,1736,315],pink,2,3);
    rim([1723,255,1703,227,1694,203],'#da34de',2,3);
    rim([1691,290,1716,307,1740,332,1754,354],'#a838dd',3,2);
    rim([1488,358,1502,350,1512,346,1528,332,1555,317],'#18767c',1,2);
    halo('#1af9e9',1517,211,28,41,.24);
    halo('#b81af0',1726,274,18,47,.28);
  }

  function strap() {
    const belt = 'M1482 384L1527 381L1557 404L1575 461L1579 617L1570 684L1563 749H1518L1531 655L1536 492L1529 441L1512 413Z';
    form(black,belt);
    form('#0f1a26','M1500 385L1525 384L1551 409L1567 457L1570 579L1564 670L1556 747H1530L1541 660L1544 476L1535 434L1521 404Z');
    line('#232c3d',3,'M1502 387L1531 414L1544 449L1546 556L1540 675L1530 746M1524 383L1552 411L1569 455L1573 607L1554 748');
    line('#060c14',7,'M1556 472L1557 584L1551 698');
    for (let y=485;y<747;y+=9) {
      const shift=Math.max(0, y-584)*.082;
      box('#2b323f',1548-shift,y,2,3);
      box('#202934',1564-shift,y,2,4);
    }
    for (const [x,y] of [[1537,435],[1539,569],[1531,655]]) {
      box('#050a12',x-4,y-4,46,51);
      box('#2b333f',x,y,38,42);
      box('#0e141f',x+3,y+4,32,34);
      box('#040912',x+6,y+5,27,28);
      box('#1d2835',x+8,y+7,22,18);
      box('#121d29',x+9,y+9,17,12);
      box('#72859d',x+1,y+2,2,23);
      box('#455b6d',x+3,y+2,28,1);
      box('#556f7e',x+32,y+30,3,3);
    }
    box('#131b29',1531,418,36,13);
    box('#2e3648',1532,416,32,4);
    weave(belt,1493,385,86,359,530);
  }

  function terminal() {
    box('#02070d',1589,442,188,162);
    box('#192733',1594,448,176,148);
    box('#040910',1598,452,168,140);
    box('#0a1117',1603,458,157,127);
    line('#3b4354',1,'M1595 584V449H1754 M1602 588H1765V460');
    for (let i=0;i<39;i++) {
      const x=int(1596,1761),y=int(455,584);
      box('#3d45518e',x,450,2,4);
      box('#59647090',x,589,2,4);
      box('#3b455c6b',1596,y,4,2);
      box('#3b455c6b',1767,y,3,2);
    }
    for (const x of [1600,1763]) for (const y of [454,586]) {
      box(black,x-3,y-3,7,7);
      box('#2d3746',x-2,y-2,5,5);
      box('#79828e',x-1,y-1,1,3);
    }
    rim([1750,451,1766,451,1766,471],'#7f32a9',2,1);
    const mint='#37f9c8';
    halo('#22f9c6',1648,512,53,54,.12);
    for (let i=0;i<5;i++) {
      box(mint,1628+i*9,480+i*6,10,14);
      box(mint,1628+i*9,531-i*6,10,14);
    }
    box(mint,1684,537,50,11);
    for (let i=0;i<8;i++) box('#a9fdeea0',1686+i*6,538,1,int(1,8));
    for (let y=460;y<585;y+=4) box('#091a271a',1604,y,157,1);
  }

  function jacket() {
    const coat='M1278 749L1292 724L1297 676L1324 646L1327 583L1340 548L1363 533L1370 493L1381 460L1415 426L1458 396L1468 382L1513 361L1602 348L1734 363L1760 379L1777 405L1800 418L1825 450L1837 487L1857 579L1872 623L1877 696L1866 749Z';
    form(ink,coat);
    // Padded left arm, shadow folds and the side pocket.
    form('#0e1c28','M1292 749L1302 684L1342 631L1334 578L1343 550L1375 534L1378 492L1406 448L1468 403L1512 411L1538 454L1531 585L1504 622L1487 712L1480 749Z');
    form('#182838','M1416 453L1464 414L1504 411L1516 440L1487 472L1450 475L1407 516Z');
    form('#050b12','M1324 667L1334 553L1368 527L1383 468L1406 448L1390 490L1380 540L1409 524L1425 521L1360 578L1374 544L1359 547L1344 570L1346 613L1361 584L1355 629L1347 636L1314 693Z');
    form('#172432','M1361 576L1378 547L1416 533L1408 590L1397 628L1389 624L1371 603L1352 630L1359 601L1377 569Z');
    form('#09131c','M1471 441L1496 436L1513 475L1493 502L1439 531L1455 487L1437 494L1442 463Z');
    form('#162432','M1431 494L1455 473L1477 464L1462 527L1431 544L1438 520L1422 528Z');
    form('#1a2938','M1354 666L1410 615L1413 589L1433 594L1487 559L1473 591L1443 627L1429 630L1393 668L1414 660L1362 726L1318 749L1330 708Z');
    form('#040b12','M1319 749L1394 673L1461 597L1450 624L1399 696L1420 689L1477 629L1474 667L1424 730L1445 712L1459 711L1492 667L1479 749Z');
    form('#142430','M1384 749L1448 681L1483 635L1477 668L1459 689L1439 726L1452 719L1435 749Z');
    form('#070d15','M1367 574L1419 526L1479 503L1474 515L1428 537L1403 570L1411 550Z');
    line('#030a10',7,'M1327 666L1337 578L1349 550L1378 539L1399 486L1408 453 M1383 601L1377 635L1330 705 M1474 437L1503 474L1488 533');
    line('#233546',2,'M1344 564L1355 552L1383 550L1419 534 M1421 448L1448 430L1480 424 M1364 702L1433 641L1458 606');
    form('#040e16','M1407 541L1472 543L1463 596L1446 618L1398 615L1394 583Z');
    form('#182838','M1413 550L1466 547L1456 593L1440 608L1407 605Z');
    line('#0a1823',3,'M1419 556L1456 555L1450 588L1437 600L1414 596Z');

    // Back panels and right shoulder.
    form('#101c27','M1494 400L1580 373L1717 381L1794 423L1824 492L1812 656L1852 749H1459L1508 629L1525 503Z');
    form('#03080d','M1498 396L1558 407L1682 430L1746 433L1784 479L1775 493L1749 473L1648 463L1553 448L1518 463Z');
    form('#080f17','M1573 431L1782 436L1772 601L1690 607L1653 647L1675 601L1548 628Z');
    form('#050a10','M1583 607L1709 603L1664 658L1606 725L1623 718L1611 749H1566L1568 674L1614 628Z');
    form('#192532','M1575 684L1639 607L1678 604L1645 644L1606 678L1608 663Z');
    form('#02080d','M1596 749L1672 665L1709 603L1745 598L1724 643L1742 622L1743 654L1692 713L1691 727L1637 749Z');
    form('#14202d','M1633 749L1696 675L1703 675L1747 616L1737 682L1708 714L1718 712L1690 749Z');
    form('#080d16','M1771 412L1814 441L1848 551L1869 638L1864 732L1848 740L1818 675L1813 554L1783 479Z');
    form('#0d0f24','M1746 405L1796 421L1816 450L1825 492L1810 461L1787 442L1791 476L1771 446Z');
    form('#080b1a','M1756 406L1806 456L1826 555L1823 598L1843 660L1838 690L1828 672L1825 631L1809 640L1801 538L1780 472Z');
    line('#050a11',12,'M1741 425L1779 479L1796 548L1799 632L1841 744 M1772 460L1791 602L1805 698L1828 749 M1519 429L1505 541L1488 675L1465 749');
    rim([1754,429,1790,464,1800,525,1805,601,1828,664,1849,738],'#2b1757',4,4);
    rim([1763,437,1781,468,1795,566,1800,620,1824,650],'#7921a4',2,3);
    rim([1755,543,1760,609,1814,699,1850,747],'#2e1552',4,3);
    rim([1763,571,1773,612,1789,631],'#7f21a9',2,2);
    rim([1744,590,1736,639,1716,689],'#121b24',4,3);
    // High collar in front of the base of the hood.
    form('#060a10','M1451 401L1469 378L1546 351L1650 342L1742 356L1772 398L1733 431L1659 426L1571 400L1510 385Z');
    form('#121d28','M1470 384L1541 360L1659 350L1734 369L1667 366L1639 375L1566 370L1633 393L1574 385L1537 374Z');
    form('#121923','M1574 398L1606 390L1716 406L1734 420L1647 413Z');
    line(black,6,'M1488 385L1562 362L1651 361L1750 375 M1577 380L1629 391L1688 388L1723 396');
    rim([1474,374,1531,358,1579,350,1645,344],'#21444e',2,2);
    weave(coat,1290,352,589,401,6300);
    strap();
    terminal();
    // A cyan street to the left and magenta signage to the right light the silhouette.
    const west = [1279,749,1292,725,1296,681,1317,654,1324,639,1325,587,1335,557,1345,542,
      1365,531,1372,495,1384,463,1404,436,1429,416,1452,402,1463,386,1485,375,1517,367];
    const east = [1694,357,1741,366,1768,384,1776,403,1801,414,1824,447,1838,496,1852,562,1864,602,
      1872,636,1875,691,1868,726];
    rim(west,'#118287',7,3);
    rim(west,'#29faea',3,3);
    rim([1296,683,1311,671,1331,645,1359,626,1343,645,1325,657],'#16f3ef',2,4);
    rim([1327,637,1342,581,1340,556,1356,539,1385,534,1402,523,1379,544],'#15e0e1',2,3);
    rim([1366,526,1394,493,1407,467,1415,442,1460,405,1483,401],'#16d9d6',2,2);
    rim([1365,530,1375,501,1398,460,1405,443,1429,425,1467,402],'#92fcf4',2,3);
    rim([1421,431,1458,399,1498,393,1473,384,1511,382,1556,356],'#59fbee',3,2);
    rim([1463,382,1492,371,1532,362,1574,356],'#2bfaeb',3,3);
    rim(east,'#831389',6,5);
    rim(east,'#a82cf1',3,2);
    rim([1717,374,1752,382,1772,399,1787,417,1822,458],'#9e61f2',2,2);
    rim([1735,394,1775,405,1743,408,1730,416],'#9327ce',3,2);
    rim([1809,431,1827,462,1846,538,1855,597,1866,617],'#e08bf8',2,2);
    rim([1840,571,1854,638,1848,657],'#7b2abb',2,3);
    halo('#27f9f5',1396,449,27,52,.24);
    halo('#e433f1',1827,467,37,98,.17);
  }

  function drizzle() {
    for (let i=0;i<540;i++) {
      const x=int(0,W), y=int(0,H);
      const color=rand()<.88 ? '#81e3f9' : '#aecaf8';
      const close=rand()<.19;
      box(color+(close?'48':'27'),x,y,close?2:1,close?int(9,44):int(3,11));
      if (rand()<.53) box('#c7fefa91',x,y,1,int(1,4));
    }
    for (let i=0;i<190;i++) {
      const x=int(850,W), y=int(579,673);
      if ((x>1310 && x<1877)||(x>1890 && x<1990)) continue;
      box('#bbfdfbb3',x,y,1,int(-15,-3));
      box('#c2fdfa89',x-2,y,5,1);
    }
    box(gradient(0,0,1090,0,[[0,'#030a108b'],[.41,'#040c1268'],[.83,'#061f2e14'],[1,'#0d203000']]),0,0,1090,H);
  }

  g.lineJoin = 'bevel';
  // Seed the layers separately so a change to the clouds cannot move a window
  // or change the noise on the jacket.
  sky();
  seed = 4017620883;
  city();
  seed = 685582681;
  roof();
  cables();
  hood();
  jacket();
  cat();
  drizzle();
}
