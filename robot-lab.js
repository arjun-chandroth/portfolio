(() => {
  const section = document.createElement('section');
  section.className = 'robot-lab';
  section.innerHTML = `<div class="lab-intro"><span>INTERACTIVE ROBOTICS</span><h2>Robot arm simulator</h2><p>Rotate the view and adjust three joints to explore forward kinematics.</p></div>
  <div class="lab-grid"><canvas aria-label="Interactive three dimensional robot arm" tabindex="0"></canvas>
  <div class="lab-controls"><label>Base rotation <output></output><input type="range" min="-180" max="180" value="30"></label>
  <label>Shoulder <output></output><input type="range" min="-80" max="100" value="45"></label>
  <label>Elbow <output></output><input type="range" min="-140" max="140" value="-65"></label>
  <button type="button">Reset pose</button><p class="lab-position" aria-live="polite"></p><small>Drag the model to orbit. Arrow keys rotate the view.</small></div></div>`;
  document.querySelector('.hero-right').closest('section').after(section);
  const canvas = section.querySelector('canvas');
  const context = canvas.getContext('2d');
  const sliders = [...section.querySelectorAll('input')];
  let yaw = -0.65, pitch = 0.46, drag;
  const radians = value => value * Math.PI / 180;
  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.scale(ratio, ratio);
    const scale = Math.min(width / 5.8, height / 4.1);
    function project([x, y, z]) {
      const horizontal = x * Math.cos(yaw) - z * Math.sin(yaw);
      const depth = x * Math.sin(yaw) + z * Math.cos(yaw);
      return [width / 2 + horizontal * scale, height * .76 - (y * Math.cos(pitch) - depth * Math.sin(pitch)) * scale];
    }
    function line(start, end, color, thickness) {
      const [left, top] = project(start), [right, bottom] = project(end);
      context.beginPath(); context.moveTo(left, top); context.lineTo(right, bottom);
      context.strokeStyle = color; context.lineWidth = thickness; context.lineCap = 'round'; context.stroke();
    }
    function joint(point, radius) {
      const [left, top] = project(point);
      const gradient = context.createRadialGradient(left - radius / 3, top - radius / 3, 1, left, top, radius);
      gradient.addColorStop(0, '#d5e8ff'); gradient.addColorStop(.42, '#398aff'); gradient.addColorStop(1, '#09244f');
      context.fillStyle = gradient; context.beginPath(); context.arc(left, top, radius, 0, Math.PI * 2); context.fill();
    }
    context.fillStyle = '#080f1c'; context.fillRect(0, 0, width, height);
    for (let step = -4; step <= 4; step++) {
      line([step / 2, 0, -2], [step / 2, 0, 2], '#18304b', 1);
      line([-2, 0, step / 2], [2, 0, step / 2], '#18304b', 1);
    }
    const [base, shoulder, elbow] = sliders.map(slider => radians(+slider.value));
    const endpoint = (origin, length, angle) => [origin[0] + length * Math.cos(angle) * Math.cos(base), origin[1] + length * Math.sin(angle), origin[2] + length * Math.cos(angle) * Math.sin(base)];
    const origin = [0, .38, 0], middle = endpoint(origin, 1.25, shoulder), tip = endpoint(middle, 1, shoulder + elbow);
    line([0, 0, 0], origin, '#153d76', 25);
    for (const [start, end] of [[origin, middle], [middle, tip]]) {
      line(start, end, '#102d57', 21); line(start, end, '#2167bd', 15); line(start, end, '#6bb5ff', 4);
    }
    [origin, middle, tip].forEach(point => joint(point, 11));
    sliders.forEach(slider => slider.previousElementSibling.textContent = slider.value + '°');
    section.querySelector('.lab-position').textContent = 'Tool position  X ' + tip[0].toFixed(2) + ' · Y ' + tip[1].toFixed(2) + ' · Z ' + tip[2].toFixed(2) + ' m';
  }
  canvas.addEventListener('pointerdown', event => { drag = [event.clientX, event.clientY]; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return;
    yaw += (event.clientX - drag[0]) * .01;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + (event.clientY - drag[1]) * .01));
    drag = [event.clientX, event.clientY]; draw();
  });
  canvas.addEventListener('lostpointercapture', () => drag = null);
  canvas.addEventListener('keydown', event => {
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    yaw += event.key === 'ArrowLeft' ? -.12 : event.key === 'ArrowRight' ? .12 : 0;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + (event.key === 'ArrowUp' ? -.1 : event.key === 'ArrowDown' ? .1 : 0))); draw();
  });
  sliders.forEach(slider => slider.addEventListener('input', draw));
  section.querySelector('button').addEventListener('click', () => {
    sliders.forEach(slider => slider.value = slider.defaultValue); yaw = -.65; pitch = .46; draw();
  });
  new ResizeObserver(draw).observe(canvas);
  draw();
})();

(() => {
  const section = document.createElement('section');
  section.className = 'robot-lab';
  section.innerHTML = `<div class="lab-intro"><span>INTERACTIVE SENSING</span><h2>LiDAR point cloud</h2><p>Explore a synthetic scan of three objects. Adjust the scan angle and range to filter returns.</p></div>
  <div class="lab-grid"><canvas aria-label="Three dimensional LiDAR point cloud"></canvas>
  <div class="lab-controls"><label>View rotation <output></output><input type="range" min="-180" max="180" value="35"></label>
  <label>Field of view <output></output><input type="range" min="10" max="180" value="120"></label>
  <label>Range (m) <output></output><input type="range" min="1" max="8" value="6"></label>
  <p class="lab-position" aria-live="polite"></p><small>Synthetic point returns. Blue intensity represents height.</small></div></div>`;
  document.querySelector('.robot-lab').after(section);
  const canvas = section.querySelector('canvas'), context = canvas.getContext('2d');
  const controls = [...section.querySelectorAll('input')];
  const points = [];
  for (const [centerX, centerZ, height] of [[2, 2, 1.5], [-2, 3, 2], [1, 5, 1]]) {
    for (let column = 0; column < 9; column++) {
      for (let row = 0; row < 12; row++) {
        const angle = column / 8 * Math.PI * 2;
        points.push([centerX + .45 * Math.cos(angle), height * row / 11, centerZ + .45 * Math.sin(angle)]);
      }
    }
  }
  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio; canvas.height = height * ratio; context.scale(ratio, ratio);
    context.fillStyle = '#080f1c'; context.fillRect(0, 0, width, height);
    const [rotation, field, range] = controls.map(control => +control.value);
    const angle = rotation * Math.PI / 180, scale = Math.min(width / 13, height / 9);
    function project([x, y, z]) {
      return [width / 2 + (x * Math.cos(angle) - z * Math.sin(angle)) * scale,
        height * .65 + ((x * Math.sin(angle) + z * Math.cos(angle)) * .4 - y) * scale];
    }
    for (let step = -6; step <= 6; step++) {
      for (const [start, end] of [[[step, 0, -6], [step, 0, 6]], [[-6, 0, step], [6, 0, step]]]) {
        context.beginPath(); context.moveTo(...project(start)); context.lineTo(...project(end));
        context.strokeStyle = '#18304b'; context.lineWidth = 1; context.stroke();
      }
    }
    const visible = points.filter(([x, y, z]) => Math.hypot(x, z) <= range && Math.abs(Math.atan2(x, z) * 180 / Math.PI) <= field / 2);
    for (const point of visible) {
      const [left, top] = project(point);
      context.fillStyle = 'hsl(210 95% ' + (43 + point[1] * 22) + '%)';
      context.beginPath(); context.arc(left, top, 2, 0, Math.PI * 2); context.fill();
    }
    controls.forEach((control, index) => control.previousElementSibling.textContent = control.value + (index === 2 ? ' m' : '°'));
    section.querySelector('.lab-position').textContent = visible.length + ' / ' + points.length + ' returns visible';
  }
  controls.forEach(control => control.addEventListener('input', draw));
  new ResizeObserver(draw).observe(canvas); draw();
})();
