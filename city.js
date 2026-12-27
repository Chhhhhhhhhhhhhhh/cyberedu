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
  const ink = '#03041a', black = '#010210', ice = '#57f9ff', pink = '#ff44d7';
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
      box('#fc5fcc',x-1,top-1,2,3);
      box('#fff4fa',x,top,1,1);
      halo('#fa238d',x,top,6,7,.56);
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
    box(vertical(0,600,[[0,'#060e32'],[.15,'#0c1951'],[.3,'#112964'],[.41,'#1556a1'],
      [.46,'#23c8f2'],[.48,'#77fcff'],[.62,'#5092ff'],[.82,'#42b7ff'],[1,'#586de8']]),0,0,W,H);
    halo('#522dc2',1440,92,670,220,.28);
    for (let i=0;i<250;i++) {
      const y=int(170,320);
      box(pick(['#040a4e18','#54baf727','#0888ed21']),int(0,W),y,int(12,240),int(1,7));
    }
    for (let i=0; i<620; i++) {
      const x=int(250,W), y=int(0,232), k=rand();
      box(k>.88?'#e7eaff':'#77adfb8c',x,y, k>.8?2:1,int(1,3));
      if (k>.962) {
        box('#a4dfffbc',x-3,y+1,7,1);
        box('#bde7ffd0',x,y-4,1,10);
        halo('#419aff',x,y,8,10,.24);
      }
    }
    cloud(398,6,593,67,132,'#1d2865','#493999');
    cloud(541,81,281,23,88,'#141f5b','#332873');
    cloud(790,-25,293,49,89,'#392785','#9841d9');
    cloud(1621,110,455,66,-65,'#252276','#b444de');
    cloud(1503,160,284,14,-42,'#18225d','#6139ab');
    halo('#8c17f2',1421,89,182,160,.74);
    halo('#eb8aff',1421,89,101,101,.88);
    // Lunar disc with irregular pixel islands of darker rock.
    const moon = new Path2D();
    for (let i=-74; i<=74; i+=2) {
      const dx=2*Math.round(Math.sqrt(75*75-i*i)/2);
      moon.rect(1421-dx,88+i,dx*2,2);
    }
    form('#fff2ff',moon);
    clip(moon,()=>{
      // Contiguous maria with stepped shores, scattered craters and bright ejecta.
      const seas = [[1391,54,29,20],[1419,33,12,10],[1442,49,13,15],[1463,64,18,13],
        [1443,82,21,14],[1403,79,9,10],[1384,103,17,16],[1398,130,16,10],[1434,122,10,12]];
      for (let y=-68;y<=68;y+=3) {
        for (let x=-68;x<=68;x+=3) {
          if (x*x+y*y>68*68) continue;
          const px=x+1421, py=y+88;
          const rock=seas.some(([u,v,rx,ry])=>((px-u)/rx)**2+((py-v)/ry)**2 < .76+rand()*.53);
          const col=rock ? pick(['#cb8dec','#d794fa','#d097f6','#e2a9fb']) :
            pick(['#efcfff','#ffe6ff','#fae3ff','#f6d7ff']);
          box(col,px,py,3,3);
        }
      }
      for (let i=0;i<43;i++) {
        const x=int(1358,1487), y=int(23,153), r=int(2,7);
        if ((x-1421)**2+(y-88)**2>63**2) continue;
        box('#bb72ef72',x-r,y-r,r*2,r*2);
        box('#fff0fd85',x-r,y-r,r*2,2);
      }
      for (let i=0;i<305;i++) box('#fffaff98',int(1347,1495),int(16,159),int(1,4),int(1,3));
    });
    cloud(1249,109,176,21,3,'#5d339c','#cb70ed');
    cloud(1430,98,253,28,-40,'#452a92','#bc70f9');
    cloud(1241,133,167,17,11,'#462c80','#a859da');
    cloud(1427,143,184,10,-16,'#433194','#9852df');
    cloud(1272,170,137,13,0,'#422886','#a953df');
    cloud(1603,109,248,32,-32,'#302076','#ad58ef');
    for (let i=0;i<155;i++) {
      const x=int(0,W), y=int(0,400);
      box('#719ff74c',x,y,1,int(4,33));
    }
  }

  const tiers = [
    { front:'#2362a0', side:'#23498e', trim:'#4087c3', lamp:.18 },
    { front:'#1a4387', side:'#132b68', trim:'#2a57ab', lamp:.29 },
    { front:'#112657', side:'#101840', trim:'#273b82', lamp:.39 },
    { front:'#091639', side:'#070c2b', trim:'#1d2d63', lamp:.37 },
    { front:'#060d26', side:'#050721', trim:'#111c43', lamp:.29 }
  ];
  const windows = ['#93d9ff','#55b4ff','#32ebff','#ffaff5','#f590cd','#fff8bb','#238bfb','#7898e8'];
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
        if (rand()<.17) box('#fbfeff',j,i,1,l);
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
      block(x,top,w,end,tier,active ? pick([pink,ice,'#8576ff']):null);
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
      block(x,y,w,412,3,left ? '#cd71ff':pick([ice,'#ec6eff','#829aff']));
      const mastX=x+Math.floor(w*.59);
      mast(mastX,y-a,a,ink,true);
      box('#fb55ce',mastX,y-a+1,1,a);
      box('#a9ddff',x+2,y+1,w*.66,2);
      box('#2c3681',x+4,y+10,2,388-y);
      for (let j=0;j<7;j++) {
        box(pick(['#a363fe80','#3cfcff8c','#8ebffdc0']),x+int(0,w-2),int(y+8,326),1,int(7,49));
      }
    }
    box('#142258',1146,153,33,163);
    box('#070b2a',1153,125,17,189);
    box('#2485d4',1147,126,3,185);
    box('#89e4ff',1152,108,1,209);
    box('#f383ff',1188,74,2,222);
    box('#c35af5',1204,132,3,194);
    for (let y=110; y<310; y+=6) {
      box(pick(['#3489ed','#5c30ad','#53ebff','#5dffff66']),1156,y,int(5,11),int(1,4));
      box('#dbbfff',1189,y,1,5);
    }
    for (let i=0;i<65;i++) box(pick([ice,'#75cfff','#b3caff']),int(1131,1209),int(283,317),int(1,3),int(6,56));
    const arc = 'M1181 193 Q1113 195 1056 214 Q1020 229 1146 230';
    line('#8248ff65',14,arc);
    line(gradient(1045,0,1168,0,[[0,pink],[.44,'#fa99ff'],[1,'#00ffff']]),6,arc);
    line('#ebffff',1.8,arc);
    box('#084a97',1167,199,9,3);
    halo('#27f5ff',1162,195,66,14,.81);
    halo('#f43eff',1056,220,40,15,.83);
    halo('#28bcff',1171,324,117,64,.65);
    halo('#ee54fa',1198,156,15,118,.3);
  }

  function sign(x,y,w,h,base,light) {
    box('#1c244c',x-7,y-9,w+14,h+19);
    box('#b193dd',x-6,y-8,w+13,2);
    box('#070922',x-5,y-6,w+11,h+13);
    box(light,x-1,y-1,w+2,h+2);
    box(vertical(y,y+h,[[0,base],[1,light]]),x,y,w,h);
    for (let i=y;i<y+h;i+=4) box('#35176033',x,i,w,1);
    halo(light,x+w/2,y+h/2,w*.95+7,h*.97,.38);
  }
  function ledPanel(x,y,w,h,color) {
    sign(x,y,w,h,'#322897',color);
    for (let cy=y+3;cy<y+h-2;cy+=4) {
      for (let cx=x+2;cx<x+w-3;cx+=4) {
        if (rand()<.58) box('#ffffffa6',cx,cy,int(1,4),int(1,4));
      }
    }
  }
  function billboards() {
    ledPanel(993,353,23,118,'#00ecff');
    halo('#13fdff',1006,408,38,106,.79);
    ledPanel(1248,375,17,37,pink);
    ledPanel(1319,371,34,20,'#ff4bde');
    ledPanel(1856,393,37,17,pink);
    ledPanel(959,520,20,24,'#ff458e');
    sign(1932,301,56,102,'#ae14d0','#ff46ca');
    for (let i=0;i<17;i++) {
      const k=1-Math.abs(i-8)/10;
      const h=int(6,44)*k;
      box('#ffbbf1',1936+3*i,352-h,2,h*2);
      box('#ffffff',1936+3*i,351-h*.7,1,h*1.4);
    }
    // Cherry tree growing on the lower magenta display.
    sign(1049,432,87,71,'#9625cc','#ff5ac6');
    const trunk = '#430d52';
    form(trunk,'M1080 503L1091 498L1094 484L1086 477L1075 472L1087 474L1080 462L1095 477L1099 468L1099 478L1117 467L1110 477L1100 483L1102 497L1111 503Z');
    const blossoms = ['#ffe7fb','#fffaff','#ff9dee','#ff63e7','#f929bf'];
    for (const [x,y,r] of [[1070,466,14],[1082,453,13],[1092,464,9],[1100,448,12],[1113,454,12],[1121,467,10]]) {
      line(trunk,1.6,'M1096 482 L'+x+' '+y);
      for (let j=0;j<68;j++) {
        const u=int(-r,r),v=int(-r,r);
        if (u*u+v*v <= r*r) box(pick(blossoms),x+u,y+v,int(1,4),int(1,3));
      }
    }
    for (let i=0;i<36;i++) box('#fff9ffba',int(1052,1131),int(437,492),2,1);
    halo('#f425e8',1093,463,94,81,.46);
  }

  function railway() {
    // Two sections of the same viaduct, with a darker underside and light rails.
    for (const [x,y] of [[1279,397],[1344,398],[1247,475],[1312,456],[1386,435],[1203,492],[1275,539]]) {
      box('#18245b',x,y,8,72);
      box('#3365ae',x,y+6,2,57);
      box('#963baf',x+8,y+4,1,60);
    }
    const highway = 'M1265 395 Q1473 400 1405 422 L1206 477 Q1148 498 1211 515 L1323 550';
    line('#382e7f',12,highway);
    line('#261f57',9,highway);
    line('#bc58db',5,highway);
    line('#fe8bff',2,highway);
    g.save();
    g.translate(0,5);
    line('#071945',3,highway);
    line('#488cff',1,highway);
    g.translate(0,-10);
    line('#ff47d9',1.5,highway);
    g.setLineDash([2,5]);
    line('#fff5ff',2,highway);
    g.restore();
    halo('#f123e8',1239,523,109,33,.45);
    halo('#fa37eb',1338,441,76,26,.34);
    halo('#6a85ff',1194,495,48,39,.4);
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
    halo('#4585ff',1264,499,168,95,.68);
    halo('#89deff',1245,581,208,44,.66);
  }
  function city() {
    district(298,19,7,23,433,0);
    mist(284,70,'#3789db');
    district(317,31,11,31,444,1);
    mist(308,85,'#6088f9');
    spires();
    mist(284,125,'#4285e5');
    district(359,39,15,43,543,2);
    mist(341,116,'#6592ea');
    district(411,51,20,52,582,3);
    mist(401,120,'#456ede');
    halo('#53bfff',1327,354,315,99,.56);
    halo('#56ddff',1946,477,208,105,.45);
    for (let j=0;j<820;j++) {
      const x=int(770,W), y=int(324,508);
      box(pick(['#c5f9ffcd','#579aff9c','#ff77eac4','#89e7ffcf']),x,y,int(1,4),int(1,5));
    }
    mist(472,92,'#5796f7');
    lowerCity();
    railway();
    for (const [x,y,w] of [[716,414,56],[785,372,64],[840,348,69],[905,349,61],[960,365,42],
      [992,387,42],[1045,439,61],[1111,478,29],[1142,511,40],[1860,413,54],[1917,385,66],[1985,346,38],[2023,402,45]]) {
      block(x,y,w,617,3,rand()>.45?'#3a84ff':null);
    }
    mist(436,174,'#477fd6');
    block(869,448,80,661,4,'#3e7be3');
    block(959,491,48,662,4);
    block(1039,508,117,664,4);
    halo('#8662f4',1075,485,93,90,.23);
    halo('#48bafe',1001,403,61,129,.34);
    billboards();
    for (let i=0;i<31;i++) {
      const x=int(390,1180);
      block(x,int(511,585),int(17,65),H,4);
    }
    for (let i=0;i<36;i++) {
      const x=int(818,1162), y=int(542,618);
      box(pick(['#65beff','#ff67cb','#a8e7ff']),x,y,int(2,9),int(1,5));
    }
    halo('#1877fd',1134,608,231,87,.69);
    halo('#2eeaff',1186,606,124,51,.42);
    halo('#ec45ff',1321,576,123,58,.69);
    halo('#8e85f7',1954,567,206,105,.43);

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
    mist(499,221,'#234889');
    box(gradient(0,0,998,0,[[0,'#020720d6'],[.42,'#030d28d9'],[.7,'#06143199'],[1,'#04143100']]),0,0,998,H);
    halo('#19427b',527,404,421,273,.38);
    halo('#4c9cff',840,648,314,70,.39);
    for (const [x,y,w] of [[0,314,183],[140,288,58],[189,417,138],[306,592,163],[446,477,53],
      [480,596,122],[571,630,62],[618,681,110],[724,707,119]]) {
      box('#030820',x,y,w,H-y);
      box(ink,x-3,y,w+6,7);
      box(ink,x+8,y-12,9,13);
      mast(x+w*.65,y-33,34,'#04071b',false);
    }
    box(gradient(275,0,913,0,[[0,'#01061a8e'],[.56,'#0615314d'],[1,'#09143c00']]),0,0,913,H);
  }

  function roof() {
    const deck = new Path2D('M838 671L968 636L1156 610L1319 596L1767 580H2098V676H838Z');
    box('#020415',840,673,1260,80);
    for (let i=842;i<W;i+=int(5,18)) {
      box(pick(['#102049','#191b4d','#0b0d27','#05091a']),i,676,int(2,8),int(21,78));
      box('#07091b',i,686,16,3);
      box('#314e87',i,676,int(1,4),int(1,9));
      if (rand()<.3) box('#1c244a',i+5,704,3,3);
    }
    clip(deck,()=>{
      box(vertical(582,678,[[0,'#152653'],[.5,'#091033'],[1,'#0b1129']]),835,577,1270,100);
      for (let i=0;i<620;i++) {
        box(pick(['#4452a584','#192867','#030318','#043769','#1d244d']),int(847,W),int(583,673),int(2,49),int(1,4));
      }
      for (const [x,w,col] of [[941,60,ice],[1053,34,'#04d9ff'],[1142,53,'#13eaff'],[1276,46,pink],
        [1350,73,ice],[1810,33,'#f422ad'],[1922,47,'#058fff'],[2032,47,pink],[2091,32,'#d340ee']]) {
        halo(col,x,634,w*2,118,.59);
        for (let j=0;j<190;j++) {
          const y=int(580,674);
          const u=x+(rand()-rand())*w*1.42, bright = Math.abs(x-u)<w*.32 && rand()<.4;
          box(bright?'#ffeefd':col+pick(['e8','91','55','45']),u-int(0,6),y,int(2,bright?16:26),int(1,3));
        }
      }
      for (let i=0;i<54;i++) {
        const x=int(935,W), y=int(588,671);
        box('#010820b5',x,y,int(2,49),int(1,3));
        if (i%3===0) {
          g.beginPath();
          g.ellipse(x,y,int(4,31),int(1,4),-.04,.1,5.7);
          g.strokeStyle = pick(['#48eaff9a','#e6deffc0','#ff5bff9c']);
          g.lineWidth = 1;
          g.stroke();
        }
      }
      line('#040a248f',4,'M998 676L1138 609 M1136 677L1225 598 M1920 584L2003 677');
    });
    rim([838,669,975,634,1156,608,1305,596],ice,2,3);
    rim([1240,600,1310,595,1830,582,2096,579],'#ff78e8',3,2);
    for (let i=0;i<160;i++) {
      const x=int(840,W);
      box(pick(['#189fffa1','#63e6ff','#ba61ff','#ff7bef']),x,673,int(2,10),int(1,3));
      if (rand()<.26) box('#a2e9ff99',x,674,1,int(3,26));
    }
    // Wet service conduit and the near wall.
    const pipe = 'M963 749 V655 Q966 638 980 638 L1051 627';
    line(black,28,pipe);
    line('#121837',18,pipe);
    line('#070820',12,pipe);
    line('#242a58',2,pipe);
    rim([951,671,951,649,963,631,974,628,1020,624],ice,2,2);
    for (const y of [660,690,712,736]) {
      box(ink,948,y,31,8);
      box('#212751',949,y,27,2);
      box('#3897bb',949,y,4,2);
    }
    box(black,999,614,82,31);
    box('#222548',1004,618,69,22);
    box('#050725',1007,622,42,16);
    box('#050822',1053,618,17,24);
    box('#4963af',1046,619,4,18);
    rim([1000,617,1044,612,1078,615],ice,2,3);
    box(ink,995,696,70,53);
    box('#161b38',1000,701,58,48);
    box('#030522',1006,709,48,40);
    box('#1e284e',1009,711,40,38);
    box('#131637',1009,713,39,7);
    mast(2048,451,130,ink,true);
    box('#09082a',2041,453,15,20);
    box('#ff57bf',2044,450,9,5);
    box('#552451',2049,475,2,107);
  }

  function cables() {
    box(ink,2070,0,28,581);
    for (let y=0;y<576;y+=22) {
      box('#110c26',2075,y,7,20);
      box('#452364',2071,y,3,21);
      box('#5c2972',2073,y+17,12,3);
      box('#170929',2091,y-12,4,22);
    }
    box('#120826',2050,113,49,87);
    box('#662a7c',2054,118,34,77);
    box('#ff38db',2055,119,14,75);
    box('#ffb9f7',2055,121,3,68);
    for (let i=0;i<14;i++) box('#970980',2059,119+i*5,11,int(1,4));
    halo('#ff29ed',2061,166,29,95,.33);
    box('#06031c',1712,0,386,34);
    box('#251844',1727,7,369,15);
    box('#04031b',1711,0,387,8);
    for (let i=1734;i<W;i+=43) {
      box('#050520',i,12,44,5);
      box('#3a214b',i+4,17,19,3);
      box('#5e216a',i+14,32,27,2);
      box(black,i,3,6,34);
    }
    box(black,1708,0,96,16);
    box('#482349',1716,13,80,2);
    for (const [p,w] of [
      ['M1757 0C1828 144 1978 192 2005 -9',7],
      ['M1887 0C1882 251 2050 206 2079 38',7],
      ['M1923 0Q1933 246 2074 167',3],
      ['M1997 174Q2013 277 2078 255',6],
      ['M2010 -4Q2030 130 2072 89',5],
      ['M1843 28Q1851 126 1913 114',3]
    ]) {
      line('#301454',w+2,p);
      line(black,w,p);
    }
    box(black,1989,179,17,14);
    box('#441a5e',1989,181,14,2);
    box('#261039',1895,88,9,12);
  }

  function cat() {
    const fur = new Path2D('M1885 629L1884 620L1891 617L1895 593L1895 563L1892 552L1899 533L1884 526L1880 513L1885 497L1887 469L1909 484L1921 483L1941 468L1940 499L1946 513L1944 523L1939 528L1957 542L1973 559L1983 580L1985 606L1980 620L1963 634L1918 638L1900 632Z');
    form('#02021a',fur);
    clip(fur,()=>{
      for (let i=0;i<230;i++) box(pick(['#170e33','#070c2b','#0b0b25']),int(1885,1985),int(473,625),int(1,3),int(1,9));
      form('#0c1534','M1898 610L1907 578L1914 568L1907 542L1926 560L1916 575L1910 598L1916 617Z');
      form('#000212','M1906 634Q1898 577 1943 577Q1978 582 1975 629Z');
      line('#0d1537',3,'M1904 621Q1894 559 1952 583');
      box('#200c41',1936,545,2,18);
    });
    const left=[1888,470,1886,494,1881,510,1883,522,1896,531,1899,535,1894,549,1897,581,1893,616,1883,621,1887,632];
    const right=[1918,484,1939,468,1938,496,1944,514,1941,523,1938,526,1956,540,1971,557,1984,581,1986,612];
    rim(left,'#0093ae',4,3);
    rim(left,ice,2,2);
    rim(right,'#a40a91',4,4);
    rim(right,'#ff4ae1',2,2);
    rim([1888,470,1907,484,1916,484],'#c86cdd',2,1);
    line('#171336',1.6,'M1888 507L1901 482L1903 501 M1936 490L1932 500');
    const tail = 'M1974 615Q2038 643 1910 634';
    line(black,17,tail);
    line('#100c29',8,tail);
    rim([1911,629,1962,632,1980,626,1994,623,1994,616,1985,612],'#872260',2,2);
    rim([1936,630,1971,629,1992,623,1989,617],pink,1,1);
    rim([1904,640,1905,630,1910,627,1925,628],'#05869a',2,2);
    box('#010217',1909,642,75,4);
    halo('#00ffff',1888,510,17,37,.27);
    halo('#ff1683',1977,563,20,39,.26);
  }

  function weave(path, x, y, w, h, count) {
    clip(path,()=>{
      for (let i=0;i<count;i++) {
        const size=int(1,5);
        box(pick(['#01021860','#03042373','#34315760','#6b71b732','#00021c80']),int(x,x+w),int(y,y+h),size,int(1,5));
      }
    });
  }
  function hood() {
    // Silhouette of the hood and the locks of hair escaping on the left.
    const cloth = 'M1479 368L1483 349L1508 312L1499 301L1501 272L1494 302L1486 272L1470 281L1491 255L1499 230L1480 247L1462 248L1482 239L1495 224L1485 230L1496 213L1473 214L1501 205L1484 195L1512 196L1538 180L1575 164L1612 154L1647 150L1671 159L1699 187L1706 215L1725 248L1736 294L1737 314L1728 324L1754 354L1741 389L1516 389Z';
    form('#05071b',cloth);
    form('#0f1434','M1504 295L1512 239L1528 208L1567 174L1631 154L1677 169L1694 196L1684 205L1693 233L1654 246L1622 268L1590 273L1563 291L1551 299L1523 309L1512 331L1507 317Z');
    form('#192044','M1517 267L1531 219L1556 194L1597 170L1636 157L1614 177L1617 184L1595 198L1586 229L1567 240L1549 277L1532 293L1552 246L1548 238L1535 261L1522 294Z');
    form('#171d41','M1661 166L1684 188L1676 205L1645 230L1606 273L1613 249L1593 261L1613 222L1616 202L1633 189L1644 173Z');
    form('#06051e','M1616 163L1644 155L1666 166L1646 164L1622 179L1613 181L1607 199L1585 224L1595 200Z');
    form('#050620','M1697 221L1715 254L1726 290L1716 281L1687 255L1645 254L1634 271L1601 277L1572 305L1544 312L1518 341L1490 352L1527 306L1573 287L1618 247L1646 232Z');
    form('#030315','M1511 341L1556 302L1588 284L1603 268L1598 280L1659 228L1639 258L1601 297L1576 310L1564 308L1541 325L1539 318Z');
    form('#181739','M1482 365L1490 352L1533 334L1577 305L1611 282L1640 280L1667 264L1678 284L1694 293L1715 333L1683 317L1657 309L1667 301L1637 304L1607 319L1584 319L1555 339L1514 357Z');
    form('#161132','M1673 180L1695 200L1720 262L1712 278L1707 249L1690 241L1682 216Z');
    form('#351038','M1717 246L1732 278L1736 309L1726 322L1715 298L1728 305Z');
    form('#901376','M1673 277L1691 292L1704 294L1731 323L1717 316L1706 305L1688 299Z');
    form('#030515','M1481 371L1536 338L1584 316L1641 298L1673 302L1667 310L1701 316L1741 343L1751 363L1680 345L1589 344L1526 361Z');
    form('#141333','M1494 369L1572 340L1628 317L1664 313L1698 322L1716 334L1673 329L1647 336L1571 344Z');
    line('#222149',3,'M1537 272L1557 222L1582 191L1622 159 M1649 175L1669 184L1678 204L1693 240 M1604 252L1620 215');
    weave(cloth,1480,152,264,213,1310);
    for (const p of [
      [1487,305,1483,279,1496,241,1516,213,1537,197],[1494,293,1495,258,1514,222,1537,202],
      [1464,276,1478,273,1497,247,1511,226],[1499,311,1500,254,1506,218,1533,189],
      [1484,291,1490,256,1505,230],[1493,238,1503,209,1534,188],[1475,272,1493,262,1508,235]
    ]) {
      rim(p,black,5);
      rim(p,'#03677e',2);
    }
    rim([1508,312,1507,224,1529,197,1563,171,1608,156,1641,153],'#087d94',5,4);
    rim([1511,277,1514,220,1537,187,1587,165,1614,156,1649,151],ice,2,4);
    rim([1493,321,1483,287,1485,265,1499,242],'#00bfd5',1,2);
    rim([1462,248,1470,249,1485,240,1496,227,1516,210],'#30e9ff',2,2);
    rim([1485,197,1494,201,1516,194,1541,181,1569,169,1610,155,1648,149],'#49faff',3,5);
    rim([1481,215,1503,206,1535,187,1516,206,1505,225],'#01cce6',3,2);
    rim([1529,217,1546,190,1565,173],'#09bbd8',2,3);
    rim([1492,303,1491,281,1488,267],'#21edfe',1,2);
    rim([1507,315,1505,273,1511,248],'#34eeff',1,2);
    rim([1484,373,1479,354,1492,334,1508,312,1518,300],'#33faff',3,2);
    rim([1646,150,1674,161,1698,185,1708,220,1723,247,1739,291,1738,312,1732,321,1750,349,1750,369],'#b10684',5,4);
    rim([1645,150,1667,157,1697,184,1706,218,1725,250,1740,292,1740,307,1736,315],pink,2,3);
    rim([1723,255,1703,227,1694,203],'#eb2199',2,3);
    rim([1691,290,1716,307,1740,332,1754,354],'#ea26b8',3,2);
    rim([1488,358,1502,350,1512,346,1528,332,1555,317],'#0d718b',1,2);
    halo('#05fcff',1517,211,28,41,.24);
    halo('#ff00b6',1726,274,18,47,.28);
  }

  function strap() {
    const belt = 'M1482 384L1527 381L1557 404L1575 461L1579 617L1570 684L1563 749H1518L1531 655L1536 492L1529 441L1512 413Z';
    form(black,belt);
    form('#101434','M1500 385L1525 384L1551 409L1567 457L1570 579L1564 670L1556 747H1530L1541 660L1544 476L1535 434L1521 404Z');
    line('#2d294e',3,'M1502 387L1531 414L1544 449L1546 556L1540 675L1530 746M1524 383L1552 411L1569 455L1573 607L1554 748');
    line('#06061d',7,'M1556 472L1557 584L1551 698');
    for (let y=485;y<747;y+=9) {
      const shift=Math.max(0, y-584)*.082;
      box('#363450',1548-shift,y,2,3);
      box('#272944',1564-shift,y,2,4);
    }
    for (const [x,y] of [[1537,435],[1539,569],[1531,655]]) {
      box('#04051a',x-4,y-4,46,51);
      box('#343450',x,y,38,42);
      box('#13112b',x+3,y+4,32,34);
      box('#03031a',x+6,y+5,27,28);
      box('#222446',x+8,y+7,22,18);
      box('#141738',x+9,y+9,17,12);
      box('#7376a6',x+1,y+2,2,23);
      box('#4a547e',x+3,y+2,28,1);
      box('#5a688c',x+32,y+30,3,3);
    }
    box('#191638',1531,418,36,13);
    box('#3c355a',1532,416,32,4);
    weave(belt,1493,385,86,359,530);
  }

  function terminal() {
    box('#010213',1589,442,188,162);
    box('#1d2443',1594,448,176,148);
    box('#030517',1598,452,168,140);
    box('#0b1021',1603,458,157,127);
    line('#494466',1,'M1595 584V449H1754 M1602 588H1765V460');
    for (let i=0;i<39;i++) {
      const x=int(1596,1761),y=int(455,584);
      box('#4a48638e',x,450,2,4);
      box('#62658090',x,589,2,4);
      box('#48416e6b',1596,y,4,2);
      box('#48416e6b',1767,y,3,2);
    }
    for (const x of [1600,1763]) for (const y of [454,586]) {
      box(black,x-3,y-3,7,7);
      box('#363558',x-2,y-2,5,5);
      box('#808199',x-1,y-1,1,3);
    }
    rim([1750,451,1766,451,1766,471],'#b42692',2,1);
    const mint='#26ffac';
    halo('#0effad',1648,512,53,54,.12);
    for (let i=0;i<5;i++) {
      box(mint,1628+i*9,480+i*6,10,14);
      box(mint,1628+i*9,531-i*6,10,14);
    }
    box(mint,1684,537,50,11);
    for (let i=0;i<8;i++) box('#a4ffeca0',1686+i*6,538,1,int(1,8));
    for (let y=460;y<585;y+=4) box('#0710351a',1604,y,157,1);
  }

  function jacket() {
    const coat='M1278 749L1292 724L1297 676L1324 646L1327 583L1340 548L1363 533L1370 493L1381 460L1415 426L1458 396L1468 382L1513 361L1602 348L1734 363L1760 379L1777 405L1800 418L1825 450L1837 487L1857 579L1872 623L1877 696L1866 749Z';
    form(ink,coat);
    // Padded left arm, shadow folds and the side pocket.
    form('#0e1537','M1292 749L1302 684L1342 631L1334 578L1343 550L1375 534L1378 492L1406 448L1468 403L1512 411L1538 454L1531 585L1504 622L1487 712L1480 749Z');
    form('#1a2049','M1416 453L1464 414L1504 411L1516 440L1487 472L1450 475L1407 516Z');
    form('#04061a','M1324 667L1334 553L1368 527L1383 468L1406 448L1390 490L1380 540L1409 524L1425 521L1360 578L1374 544L1359 547L1344 570L1346 613L1361 584L1355 629L1347 636L1314 693Z');
    form('#191e42','M1361 576L1378 547L1416 533L1408 590L1397 628L1389 624L1371 603L1352 630L1359 601L1377 569Z');
    form('#090d28','M1471 441L1496 436L1513 475L1493 502L1439 531L1455 487L1437 494L1442 463Z');
    form('#181e42','M1431 494L1455 473L1477 464L1462 527L1431 544L1438 520L1422 528Z');
    form('#1c2349','M1354 666L1410 615L1413 589L1433 594L1487 559L1473 591L1443 627L1429 630L1393 668L1414 660L1362 726L1318 749L1330 708Z');
    form('#02051b','M1319 749L1394 673L1461 597L1450 624L1399 696L1420 689L1477 629L1474 667L1424 730L1445 712L1459 711L1492 667L1479 749Z');
    form('#161e40','M1384 749L1448 681L1483 635L1477 668L1459 689L1439 726L1452 719L1435 749Z');
    form('#07081e','M1367 574L1419 526L1479 503L1474 515L1428 537L1403 570L1411 550Z');
    line('#020617',7,'M1327 666L1337 578L1349 550L1378 539L1399 486L1408 453 M1383 601L1377 635L1330 705 M1474 437L1503 474L1488 533');
    line('#262d58',2,'M1344 564L1355 552L1383 550L1419 534 M1421 448L1448 430L1480 424 M1364 702L1433 641L1458 606');
    form('#020720','M1407 541L1472 543L1463 596L1446 618L1398 615L1394 583Z');
    form('#192049','M1413 550L1466 547L1456 593L1440 608L1407 605Z');
    line('#091130',3,'M1419 556L1456 555L1450 588L1437 600L1414 596Z');

    // Back panels and right shoulder.
    form('#111636','M1494 400L1580 373L1717 381L1794 423L1824 492L1812 656L1852 749H1459L1508 629L1525 503Z');
    form('#020413','M1498 396L1558 407L1682 430L1746 433L1784 479L1775 493L1749 473L1648 463L1553 448L1518 463Z');
    form('#080b21','M1573 431L1782 436L1772 601L1690 607L1653 647L1675 601L1548 628Z');
    form('#050618','M1583 607L1709 603L1664 658L1606 725L1623 718L1611 749H1566L1568 674L1614 628Z');
    form('#1d2142','M1575 684L1639 607L1678 604L1645 644L1606 678L1608 663Z');
    form('#010314','M1596 749L1672 665L1709 603L1745 598L1724 643L1742 622L1743 654L1692 713L1691 727L1637 749Z');
    form('#161b3c','M1633 749L1696 675L1703 675L1747 616L1737 682L1708 714L1718 712L1690 749Z');
    form('#080820','M1771 412L1814 441L1848 551L1869 638L1864 732L1848 740L1818 675L1813 554L1783 479Z');
    form('#240e32','M1746 405L1796 421L1816 450L1825 492L1810 461L1787 442L1791 476L1771 446Z');
    form('#150825','M1756 406L1806 456L1826 555L1823 598L1843 660L1838 690L1828 672L1825 631L1809 640L1801 538L1780 472Z');
    line('#050519',12,'M1741 425L1779 479L1796 548L1799 632L1841 744 M1772 460L1791 602L1805 698L1828 749 M1519 429L1505 541L1488 675L1465 749');
    rim([1754,429,1790,464,1800,525,1805,601,1828,664,1849,738],'#6a1266',4,4);
    rim([1763,437,1781,468,1795,566,1800,620,1824,650],'#b01188',2,3);
    rim([1755,543,1760,609,1814,699,1850,747],'#650f5b',4,3);
    rim([1763,571,1773,612,1789,631],'#b5118a',2,2);
    rim([1744,590,1736,639,1716,689],'#151932',4,3);
    // High collar in front of the base of the hood.
    form('#060718','M1451 401L1469 378L1546 351L1650 342L1742 356L1772 398L1733 431L1659 426L1571 400L1510 385Z');
    form('#141937','M1470 384L1541 360L1659 350L1734 369L1667 366L1639 375L1566 370L1633 393L1574 385L1537 374Z');
    form('#151531','M1574 398L1606 390L1716 406L1734 420L1647 413Z');
    line(black,6,'M1488 385L1562 362L1651 361L1750 375 M1577 380L1629 391L1688 388L1723 396');
    rim([1474,374,1531,358,1579,350,1645,344],'#214360',2,2);
    weave(coat,1290,352,589,401,6300);
    strap();
    terminal();
    // A cyan street to the left and magenta signage to the right light the silhouette.
    const west = [1279,749,1292,725,1296,681,1317,654,1324,639,1325,587,1335,557,1345,542,
      1365,531,1372,495,1384,463,1404,436,1429,416,1452,402,1463,386,1485,375,1517,367];
    const east = [1694,357,1741,366,1768,384,1776,403,1801,414,1824,447,1838,496,1852,562,1864,602,
      1872,636,1875,691,1868,726];
    rim(west,'#037a95',7,3);
    rim(west,'#17fdff',3,3);
    rim([1296,683,1311,671,1331,645,1359,626,1343,645,1325,657],'#00e3fa',2,4);
    rim([1327,637,1342,581,1340,556,1356,539,1385,534,1402,523,1379,544],'#00cbe9',2,3);
    rim([1366,526,1394,493,1407,467,1415,442,1460,405,1483,401],'#02cbe1',2,2);
    rim([1365,530,1375,501,1398,460,1405,443,1429,425,1467,402],'#8affff',2,3);
    rim([1421,431,1458,399,1498,393,1473,384,1511,382,1556,356],'#4cffff',3,2);
    rim([1463,382,1492,371,1532,362,1574,356],'#19fcff',3,3);
    rim(east,'#98045e',6,5);
    rim(east,'#ff16c9',3,2);
    rim([1717,374,1752,382,1772,399,1787,417,1822,458],'#fc55e7',2,2);
    rim([1735,394,1775,405,1743,408,1730,416],'#db14ab',3,2);
    rim([1809,431,1827,462,1846,538,1855,597,1866,617],'#ff84d9',2,2);
    rim([1840,571,1854,638,1848,657],'#c719a5',2,3);
    halo('#14e8ff',1396,449,27,52,.24);
    halo('#ff1ea9',1827,467,37,98,.17);
  }

  function drizzle() {
    for (let i=0;i<880;i++) {
      const x=int(0,W), y=int(0,H);
      const color=rand()<.88 ? '#79caff' : '#afabff';
      const close=rand()<.19;
      box(color+(close?'48':'27'),x,y,close?2:1,close?int(9,44):int(3,11));
      if (rand()<.53) box('#c4feff91',x,y,1,int(1,4));
    }
    for (let i=0;i<190;i++) {
      const x=int(850,W), y=int(579,673);
      if ((x>1310 && x<1877)||(x>1890 && x<1990)) continue;
      box('#b7faffb3',x,y,1,int(-15,-3));
      box('#befdff89',x-2,y,5,1);
    }
    box(gradient(0,0,1090,0,[[0,'#0105188b'],[.41,'#03091a68'],[.83,'#00123e14'],[1,'#0b144000']]),0,0,1090,H);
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
