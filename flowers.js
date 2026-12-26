/* Geometry is in flower-space units: a fully open rose has a radius of 100. */
const Flowers = (() => {
  'use strict';
  const { sin, cos, PI, pow, abs, sqrt, hypot, round } = Math;
  const tau = 2 * PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = x => Math.min(1, Math.max(0, x));
  const palettes = {
    pink: ['#1e000f', '#630529', '#bb124c', '#ff5390', '#ffa6c9', '#ffe5f4', '#ff2779'],
    red: ['#200008', '#740014', '#d70427', '#ff3144', '#ff8891', '#ffe3e7', '#ff143a'],
    white: ['#160e15', '#412e38', '#947787', '#cfbbc1', '#fff2f3', '#ffffff', '#e5cad6'],
  };
  function random(seed) {
    return () => {
      seed = Math.imul(1664525, seed) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  function ramp(colors) {
    const stops = colors.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    const table = Array.from({length: 256}, (_, i) => {
      const t = i * (stops.length - 1) / 255;
      const k = Math.min(stops.length - 2, Math.floor(t));
      return `rgb(${stops[k].map((v, j) => round(mix(v, stops[k+1][j], t-k))).join(',')})`;
    });
    return t => table[round(clamp(t) * 255)];
  }
  const silk = ramp(['#23101b','#84666c','#bda3a4','#ece0db','#fffcf9']);
  const green = ramp(['#061514','#0e3a30','#28674d','#63a47e','#c6eac8']);
  function letters(ctx, size, weight = 600) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${weight} ${size}px 'Liberation Mono', 'Courier New', monospace`;
  }
  function surface(w, h, scale, paint) {
    const image = document.createElement('canvas');
    image.width = round(w * scale);
    image.height = round(h * scale);
    const ctx = image.getContext('2d');
    ctx.save();
    ctx.scale(scale, scale);
    paint(ctx);
    ctx.restore();
    return image;
  }
  function shine(canvas, blur, amount) {
    const c = canvas.getContext('2d');
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = amount;
    c.filter = `blur(${blur}px)`;
    c.drawImage(canvas, 0, 0);
    c.restore();
    return canvas;
  }
  function halo(ctx, x, y, radius, color, strength) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(.38, color + '65');
    grad.addColorStop(.72, color + '18');
    grad.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= strength;
    ctx.fillStyle = grad;
    ctx.fillRect(x-radius, y-radius, 2*radius, 2*radius);
    ctx.restore();
  }

  // Petal count, rim radius and height, spiral phase, root radius and height.
  const whorls = [
    [5, 101, 4, 1.39, 52, 14], [5, 81, -9, 2.12, 45, 7],
    [4, 65, -21, 1.15, 46, 5], [4, 53, -26, 1.94, 40, -3],
    [3, 41, -32, 1.26, 30, -13], [3, 31, -35, 2.12, 21, -19],
    [3, 19, -35, .84, 13, -24], [2, 11, -36, 2.45, 3, -27],
  ];
  const roseWords = 'rosepeonysoftbloomblush';
  function petal(ctx, spec, layer, index, shade, rnd) {
    const [count, radius, height, phase, root, base] = spec;
    const angle = phase + index * tau / count;
    const arc = PI / count * (layer === 0 ? 1.09 : 1.18);
    const rows = Math.max(6, round(7 + radius * .064));
    const cols = Math.max(6, round(arc * radius * .46));
    const tilt = (rnd() - .5) * .025;
    const seed = Math.floor(rnd() * roseWords.length);
    const points = [];
    for (let row=0; row<=rows; row++) {
      const t = row / rows;
      const curve = 1 - t;
      const stripe = [];
      for (let col=0; col<=cols; col++) {
        const u = 2*col/cols - 1;
        const corner = pow(abs(u), 3.4);
        const a = angle + arc * u * (.90+.1*t) + curve * (.04+layer*.023);
        const scallop = .022 * sin(4*u+angle) + .012 * sin(7*u+index) + tilt;
        const spread = 1 - corner * .108 + scallop + u*.052;
        // The outer rows curl toward the viewer; the heart stays upright.
        const r = mix(root, radius*spread, t);
        const rimLift = (.02*corner + scallop*.5 + .074*u)*radius;
        const h = mix(base, height+rimLift, t) - sin(t*PI)*(layer===1?3:1);
        const x = r*cos(a);
        const y = h + r*.609*sin(a);
        const rim = pow(t, 3.6);
        const light = .092 + .42*t + .365*rim + .068*sin(u*3+angle) + .04*cos(7*a) - .096*corner;
        const hot = Math.min(1,layer*.21);
        const key = clamp(mix(light, .22+.37*t,hot) + (rnd()-.5)*.15);
        stripe.push({x, y, key});
      }
      points.push(stripe);
    }
    // A velvet backing masks the letters on the petal behind this one.
    ctx.beginPath();
    for (const p of points[0]) ctx.lineTo(p.x, p.y);
    for (const strip of points) ctx.lineTo(strip[cols].x,strip[cols].y);
    for (let n=cols;n>=0;n--) ctx.lineTo(points[rows][n].x,points[rows][n].y);
    for (let n=rows;n>=0;n--) ctx.lineTo(points[n][0].x,points[n][0].y);
    ctx.closePath();
    ctx.fillStyle = shade(.016 + Math.min(layer,5)*.029);
    ctx.fill();
    letters(ctx, layer<2 ? 4.94 : 4.55, 500);
    for (let row=0; row<=rows; row++) {
      const t = row/rows;
      for (let col=0; col<=cols; col++) {
        const { x, y, key } = points[row][col];
        const letter = roseWords[(seed+row+col)%roseWords.length];
        ctx.fillStyle = shade(key);
        ctx.globalAlpha = .59 + .41*t;
        ctx.fillText(letter, x, y);
      }
    }
    ctx.globalAlpha = 1;
  }

  function rose(palette) {
    const shade = ramp(palette.slice(0, 6));
    const rnd = random(87);
    const groups = [[], [], [], []];
    whorls.forEach((spec, layer) => {
      for (let i=0; i<spec[0]; i++) {
        const front = sin(spec[3] + i*tau/spec[0]) > 0;
        const group = layer>2 ? 1 : !front ? 0 : layer===0 ? 3 : 2;
        groups[group].push({spec, layer, i, depth: sin(spec[3]+i*tau/spec[0]) * spec[1]});
      }
    });
    function heart(ctx) {
      ctx.fillStyle=shade(.07);
      ctx.beginPath();
      ctx.ellipse(0,-3,70,50,0,0,tau);
      ctx.fill();
      letters(ctx, 4.6, 500);
      for(let n=0; n<120; n++) {
        const a = tau*n/120;
        for(let i=0; i<16; i++) {
          ctx.fillStyle = shade(.14+.21*rnd());
          const r = 1-i/19;
          ctx.fillText(roseWords[(n+i)%roseWords.length], 70*r*cos(a), 50*r*sin(a)-3);
        }
      }
    }
    const parts = groups.map((group, i) => {
      const s = surface(240, 180, 3, ctx => {
        ctx.translate(120,90);
        if (i===0) heart(ctx);
        group.sort((a,b) => a.depth-b.depth);
        for (const p of group) petal(ctx, p.spec, p.layer, p.i, shade, rnd);
      });
      return shine(s, 5, .55);
    });
    const open = surface(240, 180, 5, ctx => {
      ctx.translate(120,90);
      heart(ctx);
      for (const group of groups) {
        for (const p of group) petal(ctx, p.spec, p.layer, p.i, shade, rnd);
      }
    });
    shine(open, 6, .44);
    shine(open, 17, .16);
    parts.push(open);
    return parts;
  }

  function paper() {
    const rnd = random(1782);
    const paperWords = 'wrappingpaper';
    return surface(480, 600, 2.5, c => {
      c.translate(240,-170);
      letters(c, 4.6, 500);
      for (let i=0;i<132;i++) {
        const a = i/132 * tau;
        const back = cos(a) < 0;
        for (let j=0;j<80;j++) {
          const t = j / 79;
          const x = sin(a)*(30+154*pow(t,1.5));
          const y = 589-(back?293:199)*t + cos(a)*(back?80:88)*t*t + 4*sin(6*a)*t;
          const side = pow(abs(sin(a)),4);
          if (!back && abs(sin(a))<.78 && j>43) continue;
          c.fillStyle = silk(.32+rnd()*.64);
          c.globalAlpha = (back ? .83 : .38 + .5*side) * (.52+.48*t);
          c.fillText(paperWords[(j+2*i)%13], x + (rnd()-.5)*2.1,y + (rnd()-.5)*3.2);
        }
      }
      letters(c, 4.9);
      for (let i=0;i<33;i++) {
        const u = (i/32)*2-1;
        for (let j=0;j<42;j++) {
          const t = j/41;
          const x = u*(28+29*t)+Math.sin(i)*1.2+(rnd()-.5)*1.4;
          const y = 592+(159-8*u*u)*t + rnd()*2;
          c.fillStyle = silk(.51+.23*cos(14*u)+rnd()*.27);
          c.globalAlpha = .28+.37*rnd();
          c.fillText(paperWords[(i+j)%13], x,y);
        }
      }
    });
  }

  function foliage() {
    const rnd = random(123);
    const leafWords = 'stemleafsage';
    const foliage = surface(480, 600, 2.5, c => {
      c.translate(240,-170);
      for (let i=0; i<21; i++) {
        const spread = (i-10)/10;
        const end = 255+156*spread*spread;
        const tip = spread*(171+22*rnd());
        const curve = 6+14*rnd();
        letters(c, 4.7);
        for (let j=0; j<106; j++) {
          const t = j/105;
          const x = spread*18*(1-t)+tip*t+sin(t*PI)*curve*spread;
          const y = mix(584,end,t);
          for (let k=-1; k<2;k++) {
            c.globalAlpha = .39+.32*rnd();
            c.fillStyle = green(.15+.45*rnd()+(k===0?.16:0));
            c.fillText(leafWords[(j+i+k+1)%12], x+2.55*k+rnd(),y+rnd());
          }
        }
      }
      for (let ring=0; ring<3;ring++) {
        const count = [31,23,13][ring];
        for (let i=0;i<count;i++) {
          const a = (i + .5 + (rnd()-.5)*.3)/count*tau;
          const x = (199-24*ring+4*sin(5*a))*sin(a);
          const y = 368+(166-21*ring)*cos(a)+rnd()*6;
          if (y>488 && Math.abs(x)<99) continue;
          const r = 9+rnd()*4;
          c.save();
          c.translate(x,y);
          c.rotate(-a+sin(i)*.3);
          c.scale(.82+ rnd()*.23, 1.08);
          c.globalAlpha = 1;
          c.fillStyle = green(.025);
          c.beginPath(); c.arc(0,0,r,0,tau); c.fill();
          letters(c, 4.3);
          for(let k=-5; k<=5;k++) {
            const w = sqrt(26-k*k);
            for(let j= -w; j<=w; j+=1.25) {
              c.fillStyle = green(.18 + rnd()*.59 + .14*sin(j*.8));
              c.globalAlpha = .5+rnd()*.5;
              c.fillText(leafWords[(i+k+5+round(j+w))%12], j*r/5, k*r/5);
            }
          }
          c.restore();
        }
      }
    });
    return shine(foliage, 4, .3);
  }

  function bow() {
    const rnd = random(398);
    const word = 'ribbonsilksatin';
    const image = surface(310, 280, 3, c => {
      c.translate(155,61);
      letters(c,4.1,600);
      function band(path, length, brightness) {
        for(let i=0;i<=length;i++) {
          const t = i/length;
          const [x,y,w] = path(t);
          const [nx,ny] = path(t+.001);
          const dx = nx-x, dy = ny-y;
          const mag = hypot(dx,dy);
          for(let j=0;j<9;j++) {
            const u = j/4-1;
            const shine = brightness(t) + .115*cos(u*6) + (rnd()-.5)*.42;
            c.fillStyle = silk(shine);
            c.globalAlpha = .51 + .33*rnd();
            c.fillText(word[(i+j)%word.length], x + w*u*dy/mag + rnd()*.53, y - w*u*dx/mag + rnd()*.53);
          }
        }
      }
      for(const sign of [-1,1]) {
        band(t=>[sign*(7+80*t-26*t*t), 4+182*t, 8.5+1.8*t], 95, t=>.85-.12*sin(t*PI));
        band(t=>[sign*105*sin(t*PI), -21*sin(t*tau), 8.5+2.6*cos(t*tau)], 129, t=>.76+.2*sin(t*tau));
      }
      letters(c,4.2);
      for(let x=-8; x<=8; x++) for(let y=-6; y<=6; y++) {
        if(x*x/74+y*y/44>1) continue;
        c.globalAlpha=.74+rnd()*.26;
        c.fillStyle=silk(.89-.22*abs(x/8)+rnd()*.2);
        c.fillText(word[(x+y+16)%word.length],x*2+ rnd(),y*2+rnd());
      }
    });
    shine(image,4,.33);
    return shine(image,18,.18);
  }

  function fallingPetal(palette, soft) {
    const shade = ramp(palette.slice(0,6));
    const img = surface(54, 48, 2, c => {
      c.translate(27,24);
      letters(c,4.5);
      for(let i=-8; i<=8; i++) {
        const u=i/8;
        const h = sqrt(1-.98*u*u);
        for(let j=0; j<=11*h; j++) {
          const v = j/11/h;
          const x = i*2.22*(1.02-.14*v);
          const y = (v-.5)*25*h+2*sin(2.5*u)+1.25*cos(u*6)+5*u*u;
          c.fillStyle=shade(.23+.45*v+.14*sin(2*u)+.065*sin(j*4+i));
          c.fillText(roseWords[(j+i+8)%roseWords.length],x,y);
        }
      }
    });
    shine(img, 6, 1);
    if(!soft) return img;
    return surface(54,48,2,c=>{ c.filter='blur(6px)'; c.drawImage(img,0,0,54,48); });
  }
  function create(color) {
    const palette = palettes[color];
    return {
      color: palette[6],
      rose: rose(palette),
      petals: [fallingPetal(palette, false),fallingPetal(palette,true)],
    };
  }
  return { create, paper, foliage, bow, halo, random, mix, clamp };
})();
