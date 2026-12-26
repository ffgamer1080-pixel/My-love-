const Bouquet = (() => {
  'use strict';
  const { sin, cos, PI, min, max, round, pow, abs } = Math;
  const { halo, random, mix, clamp } = Flowers;
  const tau = 2*PI;
  const canvas = document.querySelector('#bouquet');
  const ctx = canvas.getContext('2d', {alpha: false});
  const opening = document.querySelector('#opening');
  const closing = document.querySelector('#closing');
  const line = closing.querySelector('span');
  const tag = document.querySelector('#tag');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = random(9823);
  let config, art, wrap, foliage, ribbon, words, start, pausedAt, last, frame;
  let width, height, scale, px, tagW, tagH, tagSize, sceneTime;
  let still = motion.matches;
  const ease = x => { x = clamp(x); return x*x*(3-2*x); };
  const smooth = (a,b,t) => ease((t-a)/(b-a));
  const petals = Array.from({length: 75}, (_,i) => ({
    x: rnd(), y: rnd(), phase: rnd()*tau, speed: .038+rnd()*.056,
    size: .34+rnd()*.52, soft: i%2, depth: rnd(), spin: rnd()*1.75-.67,
  }));
  const motes = Array.from({length: 190}, () => [rnd(), rnd(), .45+1.15*rnd(), rnd()*tau]);
  const glints = Array.from({length: 74}, (_,i) => {
    const t = rnd()*PI;
    const side = i%2?1:-1;
    if(i<14) return [side*106*sin(t), 586-21*sin(2*t), rnd()*tau, 0];
    if(i<20) return [side*(10+55*t/PI),587+176*t/PI, rnd()*tau, 0];
    const a = i*.84;
    return [cos(a)*(.35+.65*rnd()),sin(a)*(.45+.4*rnd()), rnd()*tau, 1];
  });
  // Back to front: bud time, stem tip, open radius, tilt, foreshortening.
  const roses = [
    [8.04, 5, 226, 92, .05, .78],
    [3.44,-81, 253, 91,-.19, .84],
    [4.56, 87, 264, 92, .28, .79],
    [5.72,-134,354,93,-.33, .91],
    [6.91, 141,375,92, .32, .88],
    [9.19,-10, 415,101,-.04,1.03],
    [-3,    1, 319,119, .035,1],
  ];
  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    px = min(2.5, max(1.5, devicePixelRatio), Math.sqrt(4600000 / max(1, width*height)));
    canvas.width = round(width * px);
    canvas.height = round(height * px);
    // Reserve space for the entire dedication before its first letter appears.
    line.textContent=config.closing;
    closing.classList.add('complete');
    const narrow = height/width > 1.14;
    const head = opening.offsetHeight;
    const foot = closing.offsetHeight;
    const margin = narrow ? max(67, height*.064) : 6;
    const half = height * .5;
    scale = max(.16, min(width/510, height/818, (half-head-margin-12)/286, (half-foot-margin-12)/325));
    const top = narrow ? half-341*scale : height*.087;
    const bottom = narrow ? half+395*scale : height*.927;
    opening.style.top = `${max(margin+head/2, top)}px`;
    closing.style.top = `${min(height-margin-foot/2, bottom)}px`;
    tagSize = max(1, min(1.21, .94/scale));
    const label = tag.querySelector('span');
    const count = Array.from(config.recipient).length;
    tagH = (count>14?51:43)*tagSize;
    tagW = min(155, max(105, 34+count*8.7))*tagSize;
    tag.style.setProperty('--unit', `${scale*tagSize}px`);
    tag.style.width = `${tagW*scale}px`;
    tag.style.height = `${tagH*scale}px`;
    let font = (count>22 ? 11.7 : 13.6)*scale*tagSize;
    tag.style.fontSize = `${font}px`;
    while (label.offsetHeight > tagH*scale*.78 && font>6) {
      font *= .91;
      tag.style.fontSize = `${font}px`;
    }
  }
  function sparkle(x, y, bright, size) {
    if(bright < .04) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= bright;
    halo(ctx, 0,0, size*2, '#ffd8ea', .45);
    ctx.fillStyle = '#fff7fc';
    ctx.beginPath();
    for (let i=0;i<4;i++) {
      ctx.lineTo(size,0);
      ctx.quadraticCurveTo(size*.1,size*.1,0,size);
      ctx.rotate(PI/2);
    }
    ctx.fill();
    ctx.restore();
  }
  function background(t, zoom, progress, pulse) {
    const f = scale;
    const centerY = height/2 - (1-zoom)*146*f;
    ctx.fillStyle = '#000';
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.translate(width/2, centerY);
    const aura = f*(545 + zoom*190);
    ctx.scale(1.35, 1);
    halo(ctx, 0,0, aura,art.color, .108 + .025*zoom + .061*progress + pulse*.118);
    ctx.restore();
    const count = min(motes.length,round(width*height/6100));
    for(let i=0; i<count; i++) {
      const [u,v,r,p]=motes[i];
      const x=u*width + 11*sin(p+t*.55), y=v*height + 17*cos(t*.34+p);
      const a=.5+.5*cos(t+p+i);
      if(i%8===0) sparkle(x,y,a*.84, (2.3+1.4*r)*f);
      else {
        ctx.fillStyle = '#ffe3ef';
        ctx.globalAlpha = (.08+.52*a)*(.55+.45*sin(v*PI));
        ctx.beginPath(); ctx.arc(x,y,max(.4,r*f*.62),0,tau); ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }
  function wind(t,zoom,front) {
    const count = min(petals.length, round(width/scale/57)+21);
    for(let i=0; i<count; i++) {
      const p=petals[i];
      if ((p.depth>.77)!==front) continue;
      const travel = (p.y+t*p.speed)%1;
      const angle = p.phase+t*p.spin;
      const x = p.x*width + scale*(65*sin(t*.71+p.phase)+20*cos(t*.26+i));
      const y = (travel*1.16-.08)*height;
      const distance = abs(x-width/2)/scale;
      const a = (.36+.55*p.depth) * (.84+.16*sin(angle)) * (p.soft ? .71 : 1);
      const s = (1 + zoom*1.55)*p.size*scale*(front?1.13:.93);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(.84*sin(angle)+p.phase+angle*.27);
      ctx.scale(s,s*(.19+.8*abs(sin(angle+p.phase))));
      ctx.globalAlpha = a*(front && distance<170 && y>height*.25 ? .38:1);
      ctx.globalCompositeOperation='lighter';
      ctx.drawImage(art.petals[p.soft],-27,-24,54,48);
      ctx.restore();
    }
  }
  function bloom(rose, i, t, zoom) {
    const [at,x,y,r,tilt,aspect] = rose;
    if (t<at) return;
    const age=t-at;
    const main=i===6;
    const f = smooth(0,1.52,age);
    const ratio = main ? mix(1, min(.99,width/scale/710),zoom) : 1;
    const sz = r*.01 * ratio * (1 + .009*sin(2.7*t+i));
    const offset = 4*sin(t*.91+i*.87);
    ctx.save();
    ctx.translate(x+offset,y + 2.3*cos(t*.8+i) - 13*(1-f));
    ctx.rotate(tilt + .022*sin(.88*t+i*1.8) - .05*zoom);
    ctx.scale(sz, sz*aspect);
    if(i===1 || i===3 || i===5) ctx.transform(1,0,.09,1,0,0);
    if(!main) ctx.globalAlpha = .92;
    if (f===1) {
      ctx.drawImage(art.rose[4], -120, -90,240,180);
    } else {
      const bud = smooth(0,.38,age);
      const center = smooth(0,1.04,age);
      const outer = smooth(.36,1.52,age);
      const inner = smooth(.22,1.28,age);
      ctx.scale(bud, bud);
      [outer,center,inner,outer].forEach((open,k)=>{
        ctx.save();
        ctx.translate(0, (k===1?25:k>1?-8:14)*(1-open));
        ctx.scale(mix(k===1?.65:.26,1,open),mix(k===1?1.14:.64,1,open));
        ctx.drawImage(art.rose[k],-120,-90,240,180);
        ctx.restore();
      });
    }
    halo(ctx, -1, -35, 68, art.color, (config.color==='white'?.105:.27)*smooth(0,.45,age));
    if(main || age>1.15) {
      const fg = main ? 20 : 38+i*6;
      const end = main ? 38 : fg+6;
      for (let n=fg; n<end; n++) {
        const [gx,gy,phase] = glints[n];
        const light=pow(max(0, sin(t*2.2+phase+n*.19)),24);
        sparkle(gx*88,gy*57-4,light*.86,3.8);
      }
    }
    ctx.restore();
  }
  function gift(t,dx,dy,z,rotation) {
    const show=smooth(2,2.38,t);
    tag.style.visibility = show===0 ? 'hidden' : 'visible';
    if(show===0) return;
    const tilt=.395+.066*sin(2*t)+.046*cos(3.2*t);
    const x=63+2*sin(2.4*t)-max(0,tagW-118)*.36, y=659+2*cos(2.1*t);
    ctx.save();
    ctx.globalAlpha=show;
    ctx.strokeStyle='#ffede6'; ctx.lineWidth=1.14;
    ctx.beginPath(); ctx.moveTo(7,591); ctx.quadraticCurveTo(28,640,x+2,y); ctx.stroke();
    ctx.restore();
    const a = z*scale;
    const posX=dx+a*(cos(rotation)*x-sin(rotation)*(y-319));
    const posY=dy+a*(sin(rotation)*x+cos(rotation)*(y-319));
    tag.style.opacity = show;
    tag.style.transform=`translate(${posX}px,${posY-tagH*scale*.5}px) rotate(${tilt+rotation}rad) scale(${z*show})`;
  }
  function bouquet(t,zoom,progress,pulse) {
    const pull = 1-zoom;
    const z=1+zoom*1.71;
    const dx=width/2 + scale*(6*sin(t*.88)-1.6);
    const dy=height/2-scale*(pull*141+7*sin(1.15*t));
    const rotation=.018*sin(t*1.06);
    ctx.save();
    ctx.translate(dx,dy);
    ctx.scale(scale*z,scale*z);
    ctx.rotate(rotation);
    ctx.translate(0,-319);
    const wrapTime=smooth(.92,1.94,t);
    if(wrapTime>0) {
      ctx.save();
      ctx.globalAlpha=clamp(wrapTime*2);
      ctx.translate(0,205*(1-wrapTime));
      ctx.drawImage(wrap,-240,170,480,600);
      ctx.globalAlpha=smooth(1.03,1.72,t);
      ctx.drawImage(foliage,-240,170+(1-wrapTime)*61,480,600);
      ctx.restore();
    }
    gift(t,dx,dy,z,rotation);
    const bowTime=smooth(1.67,2.35,t);
    if(bowTime>0) {
      ctx.save();
      ctx.translate(0,586);
      ctx.scale(bowTime,bowTime);
      ctx.drawImage(ribbon,-155,-61,310,280);
      ctx.restore();
      for(let n=0; n<20;n++) {
        const [x,y,p]=glints[n];
        sparkle(x,y,bowTime*pow(max(0,sin(t*2.5+p)),24),5);
      }
      halo(ctx,0,586,139,'#fff4eb',.05+.18*pulse);
    }
    roses.forEach((spec,i)=>bloom(spec,i,t,zoom));
    if(config.color==='white') pulse *= .46;
    halo(ctx,-1,282,189,art.color,.08+progress*.046+pulse*.26);
    if(pulse) {
      halo(ctx,0,300,279,art.color,pulse*.33);
      halo(ctx,2,310,184,'#ffe6ee',pulse*.16);
    }
    ctx.restore();
  }
  function captions(t) {
    const opacity = smooth(1.94,2.35,t)*(1-smooth(3.5,4.15,t))+smooth(15,16.4,t);
    opening.style.opacity=opacity*.96;
    closing.style.opacity=smooth(11.13,11.45,t);
    const n=round(clamp((t-11.15)/2.08)*words.length);
    const text=words.slice(0,n).join('');
    if (text!==line.textContent) line.textContent=text;
    closing.classList.toggle('complete',n===words.length);
  }
  function draw(t) {
    sceneTime = t;
    const zoom=1-smooth(.54,2.24,t);
    const progress=smooth(4,10.7,t);
    const pulse=smooth(10.84,11.43,t)*(.28+.63*pow(.5+.5*cos(4.09*(t-11.53)),2))*(1-.54*smooth(15,16,t));
    ctx.setTransform(px,0,0,px,0,0);
    background(t,zoom,progress,pulse);
    wind(t,zoom,false);
    bouquet(t,zoom,progress,pulse);
    wind(t,zoom,true);
    captions(t);
  }
  function tick(now) {
    if(pausedAt!==null || still) return;
    if(now-last>=1000/30-1) {
      draw(max(0,(now-start)/1000));
      last=now;
    }
    frame=requestAnimationFrame(tick);
  }
  function play(settings, initial = false) {
    cancelAnimationFrame(frame);
    if(!art || config.color!==settings.color) art=Flowers.create(settings.color);
    wrap ??= Flowers.paper();
    foliage ??= Flowers.foliage();
    ribbon ??= Flowers.bow();
    config=settings;
    canvas.setAttribute('aria-label',`Seven ${config.color} roses made of glowing letters bloom above a silver bow.`);
    opening.textContent=config.opening;
    opening.dir='auto';
    closing.setAttribute('aria-label',config.closing);
    tag.querySelector('span').textContent=config.recipient;
    tag.setAttribute('aria-label',`${config.recipient} — Personalize gift tag`);
    words = typeof Intl.Segmenter==='function' ? Array.from(new Intl.Segmenter(undefined, {granularity:'grapheme'}).segment(config.closing), x=>x.segment) : Array.from(config.closing);
    size();
    still=motion.matches && initial;
    last=start=performance.now();
    pausedAt=null;
    draw(still?17:0);
    if(!still) frame=requestAnimationFrame(tick);
  }
  function pause() {
    if(pausedAt!==null) return;
    pausedAt=performance.now();
    cancelAnimationFrame(frame);
  }
  function resume() {
    if(pausedAt===null) return;
    start+=performance.now()-pausedAt;
    pausedAt=null;
    if(!still) frame=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',()=>{if(config) {size(); draw(sceneTime);}});
  motion.addEventListener('change',()=>play(config,true));
  return {play, pause, resume, time:()=>sceneTime};
})();
