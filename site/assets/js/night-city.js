(() => {
  const scene = document.querySelector('.night-city');
  if (!scene) return;

  const [sky, sketch, colour] = [...scene.querySelectorAll('canvas')].map(
    canvas => canvas.getContext('2d')
  );
  if (!sky || !sketch || !colour) return;

  const { width, height } = sky.canvas;
  const stripWidth = 3200;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const layers = [];
  const traffic = [];
  let visible = false;
  let frame = 0;
  let previousTime;
  let elapsed = 0;
  let seed = 721;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function drawSky() {
    const horizon = sky.createLinearGradient(0, 160, 0, 390);
    horizon.addColorStop(0, '#0d224b00');
    horizon.addColorStop(.62, '#407f964c');
    horizon.addColorStop(1, '#254a6800');
    sky.fillStyle = horizon;
    sky.fillRect(0, 160, width, 230);

    for (let i = 0; i < 2500; i += 1) {
      const x = random() * width;
      const distance = (x - width / 2) / (width / 2);
      const arc = 47 + 156 * (distance - .09) ** 2;
      const scatter = (random() + random() + random() - 1.5) * 67;
      const y = i < 1750 ? arc + scatter : random() * 360;
      const radius = random() < .025 ? 1.75 : .35 + random() * .65;
      sky.fillStyle = random() > .75 ? '#d5edff' : '#7fb8fd';
      sky.globalAlpha = .14 + random() * .68;
      sky.beginPath();
      sky.arc(x, y, radius, 0, Math.PI * 2);
      sky.fill();
    }
    sky.globalAlpha = 1;
  }

  function drawCity() {
    const palette = ['#526e7c', '#35535c', '#253e45', '#102932'];
    const sidePalette = ['#415a68', '#263e46', '#182d34', '#071923'];
    palette.forEach((shade, layer) => {
      const strip = document.createElement('canvas');
      strip.width = stripWidth;
      strip.height = height;
      const colour = strip.getContext('2d');
      layers.push({ strip, speed: [7, 14, 25, 43][layer] });
      const base = 356 + layer * 56;
      for (let x = 2; x < stripWidth - 30; ) {
        const buildingWidth = Math.round(27 + random() * (37 + layer * 8));
        if (x + buildingWidth >= stripWidth) break;
        const landmark = layer < 3 && random() < .10;
        const buildingHeight = landmark ? 119 + random() * 35 : 29 + random() * (67 - layer * 4);
        const top = Math.round(base - buildingHeight);
        const roofChoice = random();
        const form = landmark ? 0 : roofChoice < .20 ? 3 : roofChoice < .42 ? 2 : 4;
        const ledge = Math.round(buildingWidth * .19);
        const right = x + buildingWidth;
        const fill = new Path2D();
        fill.moveTo(x, base);
        fill.lineTo(x, top);
        if (form === 0) {
          // A stepped crown and slender spire on the taller masonry blocks.
          fill.lineTo(x + ledge, top);
          fill.lineTo(x + ledge, top - 12);
          fill.lineTo(x + ledge * 2, top - 12);
          fill.lineTo(x + ledge * 2, top - 23);
          fill.lineTo(right - ledge * 2, top - 23);
          fill.lineTo(right - ledge * 2, top - 12);
          fill.lineTo(right - ledge, top - 12);
          fill.lineTo(right - ledge, top);
        } else if (form === 2) {
          // An angled crown breaks up the glass tower silhouette.
          fill.lineTo(x + ledge, top - 18);
          fill.lineTo(right - ledge, top - 10);
        }
        fill.lineTo(right, top);
        fill.lineTo(right, base);
        fill.closePath();
        const facade = colour.createLinearGradient(x, top, x + buildingWidth, top);
        facade.addColorStop(0, shade);
        facade.addColorStop(.8, shade);
        facade.addColorStop(.81, sidePalette[layer]);
        facade.addColorStop(1, '#091725');
        colour.fillStyle = facade;
        colour.fill(fill);
        colour.strokeStyle = '#92c9dd27';
        colour.stroke(fill);
        sketch.strokeStyle = ['#618393', '#82a0b0', '#9fb9c5', '#b1cad6'][layer];
        sketch.stroke(fill);
        colour.fillStyle = '#83c3e642';
        colour.fillRect(x + 1, top, buildingWidth - 2, 1);
        const buildingShadow = colour.createLinearGradient(0, top, 0, base);
        buildingShadow.addColorStop(0, '#08172400');
        buildingShadow.addColorStop(1, layer < 2 ? '#6c8a981e' : '#07131d80');
        colour.fillStyle = buildingShadow;
        colour.fill(fill);
        if (form === 0) {
          const centre = Math.round(x + buildingWidth / 2);
          colour.fillStyle = shade;
          colour.fillRect(centre, top - 38, 2, 15);
          sketch.fillStyle = sketch.strokeStyle;
          sketch.fillRect(centre, top - 38, 1, 15);
          colour.fillStyle = '#e6a39e';
          colour.fillRect(centre, top - 38, 2, 2);
        } else if (form === 3) {
          drawWaterTank(colour, x + ledge, top, Math.round(buildingWidth * .45), shade);
        }
        for (let y = top + 10; y < Math.min(height, base - 6); y += 10) {
          if (form === 4 && layer > 0) {
            colour.fillStyle = '#92a6a52e';
            colour.fillRect(x + 3, y + 6, buildingWidth - 9, 1);
          }
          for (let windowX = x + 6; windowX < x + buildingWidth - 5; windowX += 8) {
            const lit = random();
            if (lit < .28) continue;
            colour.fillStyle = lit > .94 ? '#ffe1a3d9' : lit > .82 ? '#aedbf498' : '#63859340';
            colour.fillRect(windowX, y, form === 2 ? 5 : 3, form === 0 ? 6 : 4);
            if (lit > .6) sketch.strokeRect(windowX, y, 3, 4);
          }
        }
        x += buildingWidth + 15 + Math.round(random() * (34 + layer * 6));
      }
      if (layer === 0) drawUtilityTowers(colour);
      if (layer === 1) drawBridge(colour, 1830, 364);
      if (layer === 2) drawMetro(colour);
      if (layer === palette.length - 1) drawRoad(colour);
    });
  }

  // Draw these structures into the same cached strips as their neighbourhoods.
  function traceStructure(colour, structure, accent) {
    colour.strokeStyle = accent;
    colour.stroke(structure);
    sketch.strokeStyle = '#9bbabf';
    sketch.stroke(structure);
  }

  function drawUtilityTowers(colour) {
    const lattice = new Path2D();
    for (let x = 90; x < stripWidth - 40; x += 242) {
      const top = 223 + Math.round(random() * 57);
      lattice.moveTo(x - 10, 348);
      lattice.lineTo(x - 4, top + 8);
      lattice.lineTo(x, top);
      lattice.lineTo(x + 4, top + 8);
      lattice.lineTo(x + 10, 348);
      lattice.moveTo(x - 15, top + 12);
      lattice.lineTo(x + 15, top + 12);
      for (let y = top + 19; y < 333; y += 13) {
        lattice.moveTo(x - 5, y);
        lattice.lineTo(x + 6, y + 12);
        lattice.lineTo(x - 6, y + 12);
      }
    }
    traceStructure(colour, lattice, '#7b9d9c');
  }

  function drawBridge(colour, x, deck) {
    const span = 320;
    const leftPier = x + 65;
    const rightPier = x + span - 65;
    const crown = deck - 56;
    const structure = new Path2D();
    const cable = new Path2D();
    structure.rect(x, deck, span, 8);
    for (const pier of [leftPier, rightPier]) {
      structure.rect(pier - 4, crown, 8, 98);
      structure.rect(pier - 8, crown - 3, 16, 4);
    }
    cable.moveTo(x, deck);
    cable.quadraticCurveTo(leftPier - 14, deck - 10, leftPier, crown);
    cable.quadraticCurveTo(x + span / 2, deck + 8, rightPier, crown);
    cable.quadraticCurveTo(rightPier + 14, deck - 10, x + span, deck);
    for (let offset = 16; offset < rightPier - leftPier; offset += 16) {
      const fraction = offset / (rightPier - leftPier);
      const y = crown + 128 * fraction * (1 - fraction);
      cable.moveTo(leftPier + offset, y);
      cable.lineTo(leftPier + offset, deck);
    }
    colour.fillStyle = '#112d37';
    colour.fill(structure);
    traceStructure(colour, structure, '#597d82');
    traceStructure(colour, cable, '#80a2a5');
    colour.fillStyle = '#e6c182ae';
    for (let light = x + 12; light < x + span; light += 23) {
      colour.fillRect(light, deck + 2, 3, 1);
    }
  }

  function drawMetro(colour) {
    const deck = 408;
    const structure = new Path2D();
    structure.rect(0, deck, stripWidth, 9);
    for (let pier = 40; pier < stripWidth; pier += 80) {
      structure.rect(pier - 9, deck + 9, 18, 4);
      structure.rect(pier - 4, deck + 13, 8, 53);
    }
    colour.fillStyle = '#304650';
    colour.fill(structure);
    traceStructure(colour, structure, '#65828b');
    for (const start of [510, 2120]) {
      for (let car = 0; car < 3; car += 1) {
        const x = start + car * 49;
        const carriage = new Path2D();
        carriage.roundRect(x, deck - 15, 47, 14, 3);
        colour.fillStyle = '#9ca9ad';
        colour.fill(carriage);
        traceStructure(colour, carriage, '#4e626f');
        colour.fillStyle = '#8b6ca7';
        colour.fillRect(x + 2, deck - 6, 43, 2);
        for (let windowX = x + 5; windowX < x + 41; windowX += 8) {
          colour.fillStyle = '#e1d9b1';
          colour.fillRect(windowX, deck - 12, 5, 4);
        }
      }
    }
  }

  function drawRoad(colour) {
    const street = height - 36;
    for (let x = 16; x < stripWidth - 24; x += 76) {
      const treeHeight = 14 + Math.round(random() * 12);
      const canopy = new Path2D();
      canopy.moveTo(x - 13, street - treeHeight);
      canopy.bezierCurveTo(x - 21, street - treeHeight - 8, x - 5, street - treeHeight - 18, x + 3, street - treeHeight - 13);
      canopy.bezierCurveTo(x + 14, street - treeHeight - 19, x + 24, street - treeHeight - 5, x + 17, street - treeHeight);
      canopy.closePath();
      colour.fillStyle = '#35464a';
      colour.fillRect(x, street - treeHeight, 3, treeHeight);
      colour.fillStyle = '#173c37';
      colour.fill(canopy);
      traceStructure(colour, canopy, '#365e52');
    }
    const asphalt = colour.createLinearGradient(0, street, 0, height);
    asphalt.addColorStop(0, '#102531');
    asphalt.addColorStop(.46, '#213541');
    asphalt.addColorStop(1, '#0a1b27');
    colour.fillStyle = asphalt;
    colour.fillRect(0, street, stripWidth, 36);
    colour.fillStyle = '#45606a';
    colour.fillRect(0, street, stripWidth, 2);
    colour.fillStyle = '#a6cbc75f';
    for (let x = 20; x < stripWidth; x += 40) {
      colour.fillRect(x, street + 19, 9, 1);
    }
    const lamps = new Path2D();
    for (let x = 28; x < stripWidth; x += 100) {
      lamps.moveTo(x, street);
      lamps.lineTo(x, street - 21);
      lamps.lineTo(x + 7, street - 26);
      const pool = colour.createRadialGradient(x + 10, street, 1, x + 10, street, 26);
      pool.addColorStop(0, '#efc4805c');
      pool.addColorStop(1, '#efc48000');
      colour.save();
      colour.translate(0, street);
      colour.scale(1, .38);
      colour.translate(0, -street);
      colour.fillStyle = pool;
      colour.fillRect(x - 16, street - 26, 52, 52);
      colour.restore();
      colour.fillStyle = '#d2eee2';
      colour.fillRect(x + 7, street - 26, 5, 2);
      if (random() < .65) {
        const direction = random() < .5 ? -1 : 1;
        traffic.push({
          x: x + 24 + Math.round(random() * 34),
          lane: street + (direction < 0 ? 11 : 28),
          direction,
          speed: 17 + random() * 16,
          shade: random() < .5 ? '#52616c' : '#566755'
        });
      }
    }
    traceStructure(colour, lamps, '#53717b');
  }

  function drawWaterTank(colour, x, roof, width, shade) {
    const tank = new Path2D();
    tank.moveTo(x, roof - 10);
    tank.lineTo(x, roof - 21);
    tank.lineTo(x + width / 2, roof - 25);
    tank.lineTo(x + width, roof - 21);
    tank.lineTo(x + width, roof - 10);
    tank.closePath();
    const supports = new Path2D();
    supports.moveTo(x + 2, roof);
    supports.lineTo(x + 2, roof - 10);
    supports.lineTo(x + width - 2, roof);
    supports.lineTo(x + width - 2, roof - 10);
    colour.fillStyle = shade;
    colour.fill(tank);
    colour.stroke(tank);
    colour.stroke(supports);
    sketch.stroke(tank);
    sketch.stroke(supports);
  }

  function paintTraffic() {
    const roadSpeed = layers[layers.length - 1].speed;
    for (const car of traffic) {
      const travel = Math.floor(elapsed * (car.direction * car.speed - roadSpeed));
      const x = ((car.x + travel + 40) % stripWidth + stripWidth) % stripWidth - 40;
      if (x > width || x < -35) continue;
      const front = car.direction > 0 ? x + 19 : x;
      const rear = car.direction > 0 ? x : x + 19;
      const beam = new Path2D();
      beam.moveTo(front, car.lane);
      beam.lineTo(front + car.direction * 20, car.lane - 2);
      beam.lineTo(front + car.direction * 20, car.lane + 4);
      beam.closePath();
      colour.fillStyle = '#f9d6a124';
      colour.fill(beam);
      colour.fillStyle = car.shade;
      colour.fillRect(x, car.lane - 3, 21, 5);
      colour.fillRect(x + 5, car.lane - 6, 10, 3);
      colour.fillStyle = '#ffe1ab';
      colour.fillRect(front, car.lane, 2, 1);
      colour.fillStyle = '#e57979';
      colour.fillRect(rear, car.lane, 2, 1);
    }
  }

  function paintCity() {
    colour.clearRect(0, 0, width, height);
    for (const { strip, speed } of layers) {
      const offset = Math.floor(elapsed * speed) % stripWidth;
      colour.drawImage(strip, -offset, 0);
      if (offset + width > stripWidth) {
        colour.drawImage(strip, stripWidth - offset, 0);
      }
    }
    paintTraffic();
  }

  function advance(time) {
    if (previousTime !== undefined) elapsed += Math.min(time - previousTime, 50) / 1000;
    previousTime = time;
    paintCity();
    frame = requestAnimationFrame(advance);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    previousTime = undefined;
    if (visible && !document.hidden && !reducedMotion.matches) {
      frame = requestAnimationFrame(advance);
    }
  }

  drawSky();
  drawCity();
  paintCity();
  scene.classList.add('is-ready');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      scene.classList.toggle('is-offscreen', !visible);
      updateMotion();
    }).observe(scene);
  } else {
    visible = true;
    updateMotion();
  }
  document.addEventListener('visibilitychange', updateMotion);
  reducedMotion.addEventListener('change', updateMotion);
})();
