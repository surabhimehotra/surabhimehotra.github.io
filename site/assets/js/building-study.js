(() => {
  const button = document.querySelector('.building-study');
  const canvas = button.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 6400;
  const lime = '#dcf89b';
  const line = '#e6dcff';
  let elapsed = 0;
  let previous = 0;
  let frame = 0;
  let visible = false;
  let rotation = 0;
  let drag = null;
  let moved = false;
  let redraw = 0;

  function rotate(angle) {
    rotation = angle % (2 * Math.PI);
    if (redraw) return;
    redraw = requestAnimationFrame(() => {
      redraw = 0;
      draw();
    });
  }

  function updateControls() {
    const ready = elapsed >= duration;
    button.classList.toggle('ready', ready);
  }

  function ease(start, end) {
    const t = Math.max(0, Math.min(1, (elapsed - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function draw() {
    ctx.clearRect(0, 0, 400, 400);
    const tilt = ease(1400, 3000);
    const turn = tilt * .59 + rotation;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const scale = 1.15 - .15 * tilt;
    function point(x, y, z) {
      return [200 + (x * cos - y * sin) * scale,
        200 + 69 * tilt + (x * sin + y * cos) * (1.15 - .69 * tilt) - z * tilt];
    }
    function path(vertices, fill, stroke = line, width = .85) {
      ctx.beginPath();
      for (const vertex of vertices) ctx.lineTo(...point(...vertex));
      if (vertices.length > 2) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function glint(x, y, z, strength) {
      if (strength <= 0) return;
      const [u, v] = point(x, y, z);
      ctx.save();
      ctx.globalAlpha *= strength;
      const glow = ctx.createRadialGradient(u, v, 0, u, v, 27);
      glow.addColorStop(0, '#fffdeb');
      glow.addColorStop(.18, '#ffdc80bb');
      glow.addColorStop(1, '#ffbd4600');
      ctx.fillStyle = glow;
      ctx.fillRect(u - 27, v - 27, 54, 54);
      ctx.fillStyle = '#fffde5';
      ctx.fillRect(u - 10, v - .65, 20, 1.3);
      ctx.fillRect(u - .65, v - 6, 1.3, 12);
      ctx.restore();
    }

    function slab(x,y,w,d,z,fill,stroke) {
      path([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],fill,stroke);
    }
    function box(x,y,w,d,z,h,top,front,side) {
      const right = x+w;
      const near = y+d;
      const sideX = sin >= 0 ? right : x;
      const frontY = cos >= 0 ? near : y;
      const roof = z+h;
      path([[sideX,y,z],[sideX,near,z],[sideX,near,roof],[sideX,y,roof]],side);
      path([[x,frontY,z],[right,frontY,z],[right,frontY,roof],[x,frontY,roof]],front);
      slab(x,y,w,d,roof,top);
    }

    for (let i=-120;i<=120;i+=20) {
      path([[i,-100,0],[i,100,0]],null,'#cdbaff32');
      path([[-140,i,0],[140,i,0]],null,'#cdbaff32');
    }
    ctx.setLineDash([4,4]);
    slab(-130,-91,260,182,0,null,'#d8cbee85');
    ctx.setLineDash([]);
    const rise = ease(2650,3300);
    if (rise) {
      box(-123,-82,246,164,0,6*rise,'#584d79','#9580b9','#746195');
      slab(-116,58,188,17,6,'#adc685',lime);
      for (let i=0;i<4;i++) slab(77+i*10,53,8,26,6,'#d4c8e8');
    }
    if (rise < 1) {
      ctx.globalAlpha = 1-rise;
      const distance = 668 * ease(0,1200);
      ctx.setLineDash([distance * scale,800]);
      slab(-105,-62,210,124,0,null,lime);
      ctx.setLineDash([250*ease(450,1450),200]);
      for (const x of [-53,0,53]) {
        path([[x,-62,0],[x,-11,0]],null);
        path([[x,62,0],[x,11,0]],null);
      }
      for (const y of [-11,11]) {
        path([[-105,y,0],[105,y,0]],null);
      }
      for(let i=0;i<9;i++) path([[65,18+i*4,0],[92,18+i*4,0]],null);
      ctx.setLineDash([]);
      const tipX = -105 + Math.min(distance, 210) - Math.max(0, Math.min(distance - 334, 210));
      const tipY = -62 + Math.max(0, Math.min(distance - 210, 124)) - Math.max(0, distance - 544);
      glint(tipX, tipY, 0, 1 - ease(1100,1450));
      ctx.globalAlpha = 1;
    }

    // Each storey grows from the slab below it.
    for (let floor=0;floor<3;floor++) {
      const progress = ease(3000+floor*750,3750+floor*750);
      if (!progress) break;
      const x = [-100,-106,-78][floor];
      const width = [200,196,172][floor];
      const z = 6+floor*45;
      const h = 39*progress;
      box(x,-54,width,102,z,h,'#9586b8','#40395f','#64598a');
      const facadeY = cos >= 0 ? 48 : -54;
      const facadeX = sin >= 0 ? x + width : x;
      for (let i=1;i<12;i++) {
        const u = x+width*i/12;
        path([[u,facadeY,z],[u,facadeY,z+h]],null,'#baaade',1.3);
      }
      for (let i=1;i<7;i++) {
        const y = -54+i*102/7;
        path([[facadeX,y,z],[facadeX,y,z+h]],null,'#d8cdee');
      }
      for (let i=0;i<4;i++) {
        box(x+7+(sin >= 0 ? i : 3-i)*8,cos >= 0 ? 48 : -61,3,7,z,h,lime,'#d6ed97','#899e65');
      }
      box(x-8,-62,width+16,124,z+h,6*progress,'#e6dff5','#b8a8d8','#9482b8');
      if (progress < 1) {
        const level = z + 45 * progress;
        const left = x - 8;
        const right = x + width + 8;
        const strength = Math.sin(Math.PI * progress);
        ctx.save();
        ctx.globalAlpha = strength;
        const edge = [[left,62,level],[right,62,level]];
        path(edge, null, '#ffca5544', 8);
        path(edge, null, '#fff2ad', 2);
        ctx.restore();
        glint(left + (right - left) * progress, 62, level, strength);
      }
    }
    const roof = ease(5400,duration);
    if (roof) {
      slab(-73,-49,162,98,141,'#9588b3');
      slab(-65,12,144*roof,28,141,lime);
      box(-60,-42,87,47,141,23*roof,'#f5edff','#b9a9da','#80739e');
      for (let i=0;i<5;i++) slab(37+i*10,-38,7,38*roof,141,'#43395e');
      if (roof < 1) glint(-65 + 144 * roof, 26, 141, Math.sin(Math.PI * roof));
    }
  }

  function tick(now) {
    const delta = now-previous;
    if (delta >= 1000/30) {
      elapsed = Math.min(duration, elapsed+Math.min(delta,100));
      previous = now;
      draw();
    }
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else updateControls();
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (reduced.matches) rotation = 0;
    if (reduced.matches) elapsed = duration;
    updateControls();
    draw();
    if (visible && !document.hidden && elapsed < duration) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  new ResizeObserver(() => {
    const size = Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2));
    if (!size || canvas.width === size) return;
    canvas.width = canvas.height = size;
    ctx.setTransform(size/400,0,0,size/400,0,0);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    if (elapsed < duration) return;
    drag = { id: event.pointerId, x: event.clientX, angle: rotation, width: canvas.clientWidth };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    if (!moved && Math.abs(distance) < 5) return;
    moved = true;
    rotate(drag.angle + distance * Math.PI * 2 / drag.width);
  });
  button.addEventListener('lostpointercapture', event => {
    if (event.pointerId === drag?.id) drag = null;
  });
  button.addEventListener('keydown', event => {
    if (elapsed < duration || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    rotate(rotation + (event.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 12);
  });
  function replay() {
    if (reduced.matches) {
      rotate(rotation + Math.PI / 4);
      return;
    }
    rotation = 0;
    elapsed = 0;
    sync();
  }
  button.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch' && drag?.id === event.pointerId && !moved) {
      replay();
    }
  });
  button.addEventListener('click', event => {
    if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) return;
    if (!event.detail || !moved) replay();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  sync();
})();
