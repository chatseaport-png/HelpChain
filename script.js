function sendMail() {
  // collect form values
  const parms = {
    name: document.getElementById("name")?.value || "",
    email: document.getElementById("email")?.value || "",
    message: document.getElementById("message")?.value || ""
  };

  // Basic validation
  if (!parms.email) {
    return Promise.reject(new Error('Please enter an email address.'));
  }

  // EmailJS: make sure the library is loaded and `send` is available.
  if (window.emailjs && typeof emailjs.send === 'function') {
    const SERVICE_ID = 'service_3t6nlt2';
    const NOTIFICATION_TEMPLATE_ID = 'template_6a0mo5s';  // Template for your notification
    const AUTOREPLY_TEMPLATE_ID = 'template_lmy5uwi';    // Template for auto-reply

    // Send both emails (notification to you and auto-reply to sender)
    return Promise.all([
      // Send notification to you
      emailjs.send(SERVICE_ID, NOTIFICATION_TEMPLATE_ID, parms),
      // Send auto-reply to the person who contacted you
      emailjs.send(SERVICE_ID, AUTOREPLY_TEMPLATE_ID, parms)
    ]);
  } else {
    // EmailJS not available — return a rejected promise so caller can handle it
    console.warn('EmailJS is not available. Make sure the EmailJS script is included and initialized.');
    return Promise.reject(new Error('EmailJS is not available on this page.'));
  }
}

// Galaxy starfield background
(() => {
  function initGalaxy() {
    const canvas = document.getElementById('galaxy-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const DPR = Math.max(1, Math.floor(window.devicePixelRatio || 1));
    let stars = [];
    let w = 0, h = 0, time = 0;

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * DPR;
      canvas.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      createStars();
    }

    function rand(min, max) { return Math.random() * (max - min) + min; }

    function createStars() {
      const area = w * h;
      const density = 0.00025; // stars per pixel
      const count = Math.min(900, Math.max(200, Math.floor(area * density)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: rand(0.3, 1.2),
        baseA: rand(0.3, 0.9),
        twinkle: rand(0.001, 0.004),
        phase: Math.random() * Math.PI * 2,
        hue: rand(200, 250), // cool blue/purple hues
      }));
    }

    function drawNebula() {
      // Soft radial glows to suggest a galaxy/nebula
      const gradients = [
        { x: w * 0.25, y: h * 0.35, r: Math.max(w, h) * 0.5, from: 'rgba(33, 150, 243, 0.08)', to: 'rgba(2, 6, 23, 0.0)' },
        { x: w * 0.75, y: h * 0.25, r: Math.max(w, h) * 0.45, from: 'rgba(99, 102, 241, 0.08)', to: 'rgba(2, 6, 23, 0.0)' },
        { x: w * 0.5, y: h * 0.75, r: Math.max(w, h) * 0.55, from: 'rgba(56, 189, 248, 0.06)', to: 'rgba(2, 6, 23, 0.0)' },
      ];
      gradients.forEach(g => {
        const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
        grad.addColorStop(0, g.from);
        grad.addColorStop(1, g.to);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function frame() {
      time += 1;
      // Space base
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, w, h);

      drawNebula();

      // Stars
      for (const s of stars) {
        const alpha = s.baseA + Math.sin(time * s.twinkle + s.phase) * 0.2;
        ctx.fillStyle = `hsla(${s.hue}, 80%, 85%, ${Math.max(0, Math.min(1, alpha))})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGalaxy);
  } else {
    initGalaxy();
  }
})();