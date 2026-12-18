(() => {
  const plot = document.querySelector(".map-plot");
  const canvas = plot.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const anchors = {
    acts: [0.248, 0.34], cater: [0.731, 0.298],
    teal: [0.211, 0.62], svibench: [0.681, 0.704],
  };
  const points = [...plot.querySelectorAll(".map-point")];
  const field = document.createElement("canvas");
  let focused = null;
  let hovered = null;

  function drawField(scale) {
    const brush = field.getContext("2d");
    brush.scale(scale, scale);
    let seed = 784;
    function noise() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    }
    const palette = ["#9abffc", "#739af8", "#5878f5", "#3b59ee", "#223fe5", "#1238da", "#162db9"];
    const {sin, cos, PI, exp} = Math;
    const wave = 2 * PI;
    for (let row = 0; row <= 105; row++) {
      const depth = row / 105;
      const edge = (depth * 2 - 1) ** 6;
      const curve = [];
      for (let column = 0; column <= 172; column++) {
        const along = column / 172;
        const side = (along * 2 - 1) ** 6;
        const phase = wave * (1.36 * along - 0.47 * depth + 0.11);
        const ridge = exp(-34 * (along - 0.66 + 0.26 * depth) ** 2);
        const height = 0.51 + 0.35 * (depth - 0.5) + 0.143 * cos(phase)
          + 0.083 * sin(wave * (1.1 * depth + 1.9 * along)) - 0.15 * ridge * cos(wave * (depth - 0.17));
        const across = 0.5 + 0.83 * (along - 0.5) - 0.15 * (depth - 0.5)
          + 0.031 * sin(phase + depth * 3) - 0.027 * cos(depth * wave);
        const scatter = 0.5 + 18 * side + 5 * edge;
        const horizontal = across * 640 + noise() * scatter;
        const vertical = height * 432 + noise() * scatter;
        const tone = Math.max(0, Math.min(6, Math.round(1.15 + 2.9 * depth + 1.34 * sin(phase) + 1.3 * ridge)));
        brush.fillStyle = palette[tone];
        brush.globalAlpha = (0.57 + noise() * 0.34 + 0.25 * depth) * (1 - side) * (1 - 0.5 * edge);
        brush.beginPath();
        brush.arc(horizontal, vertical, 0.79 + 0.49 * depth + noise() * 0.35, 0, wave);
        brush.fill();
        curve.push([horizontal, vertical]);
        if (noise() > 0.21) {
          brush.globalAlpha *= 0.49;
          brush.beginPath();
          brush.arc(horizontal + noise() * 46, vertical + noise() * (15 + 65 * (side + edge)), 0.7, 0, wave);
          brush.fill();
        }
      }
      if (row % 3 === 0) {
        brush.beginPath();
        for (const [horizontal, vertical] of curve.slice(13, -13)) brush.lineTo(horizontal, vertical);
        brush.strokeStyle = "#3550ed";
        brush.globalAlpha = 0.16;
        brush.lineWidth = 0.55;
        brush.stroke();
      }
    }
  }

  function drawMarkers() {
    const frame = canvas.getBoundingClientRect();
    if (!frame.width) return;
    context.setTransform(canvas.width / frame.width, 0, 0, canvas.height / frame.height, 0, 0);
    context.clearRect(0, 0, frame.width, frame.height);
    context.drawImage(field, 0, 0, frame.width, frame.height);
    for (const point of points) {
      const [across, depth] = anchors[point.dataset.point];
      const active = (hovered || focused) === point;
      const label = point.getBoundingClientRect();
      const horizontal = across * frame.width;
      const vertical = depth * frame.height;
      const start = label.left - frame.left + label.width * 0.43;
      const top = depth < 0.5;
      const from = top ? label.bottom - frame.top : label.top - frame.top;
      context.beginPath();
      context.moveTo(start, from);
      context.lineTo(start, from + (vertical - from) * 0.43);
      context.lineTo(horizontal, vertical);
      context.strokeStyle = active ? "#123be7" : "#768ccddd";
      context.lineWidth = active ? 1.6 : 1;
      context.stroke();

      const radius = active ? 7 : 5.2;
      const first = point.dataset.point === "acts" || point.dataset.point === "teal";
      context.beginPath();
      context.arc(horizontal, vertical, radius + 4, 0, 2 * Math.PI);
      context.fillStyle = "#ffffffd9";
      context.fill();
      context.beginPath();
      context.arc(horizontal, vertical, radius, 0, 2 * Math.PI);
      context.fillStyle = first ? "#2448ed" : "#fff";
      context.fill();
      context.lineWidth = first ? 1 : 2.5;
      context.strokeStyle = "#2448ed";
      context.stroke();
    }
  }

  function resize() {
    const density = Math.max(1.5, Math.min(window.devicePixelRatio, 2.5));
    const width = Math.round(plot.clientWidth * density);
    const height = Math.round(plot.clientHeight * density);
    if (width && (field.width !== width || field.height !== height)) {
      canvas.width = field.width = width;
      canvas.height = field.height = height;
      drawField(width / 640);
    }
    drawMarkers();
  }
  for (const point of points) {
    point.addEventListener("pointerenter", () => { hovered = point; drawMarkers(); });
    point.addEventListener("pointerleave", () => { hovered = null; drawMarkers(); });
    point.addEventListener("focus", () => { focused = point; drawMarkers(); });
    point.addEventListener("blur", () => { focused = null; drawMarkers(); });
  }
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(plot);
  else window.addEventListener("resize", resize);
  document.fonts.ready.then(drawMarkers);
})();
