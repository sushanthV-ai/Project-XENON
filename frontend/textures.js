/**
 * Procedural 2048x1024 WebGL2 Texture Atlas (8x4 grid of 256x256 tiles)
 * Generated 100% offline on startup for realistic materials at 60 FPS.
 */
window.XenonTextures = (() => {
  const COLS = 8;
  const ROWS = 4;
  const TILE = 256;

  function drawAtlasCanvas() {
    const c = document.createElement("canvas");
    c.width = COLS * TILE;
    c.height = ROWS * TILE;
    const ctx = c.getContext("2d");

    const tileOrigin = (id) => ({
      x: (id % COLS) * TILE,
      y: Math.floor(id / COLS) * TILE,
    });

    const fillTile = (id, fn) => {
      const { x, y } = tileOrigin(id);
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.rect(0, 0, TILE, TILE);
      ctx.clip();
      fn(ctx, TILE);
      ctx.restore();
    };

    // 0: Realistic Asphalt with aggregate grain
    fillTile(0, (g, s) => {
      g.fillStyle = "#272b33";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 1400; i++) {
        const px = (i * 73) % s;
        const py = (i * 137) % s;
        g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.12)";
        g.fillRect(px, py, 2, 2);
      }
    });

    // 1: Sidewalk Paver Stones
    fillTile(1, (g, s) => {
      g.fillStyle = "#7a828e";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#5c636e";
      g.lineWidth = 3;
      for (let x = 0; x <= s; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, s);
        g.stroke();
      }
      for (let y = 0; y <= s; y += 32) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(s, y);
        g.stroke();
      }
    });

    // 2: Modern Tech Glass Curtain Wall (Intel Office & IT Parks)
    fillTile(2, (g, s) => {
      const grad = g.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, "#1c4e78");
      grad.addColorStop(0.5, "#2b73a8");
      grad.addColorStop(1, "#143857");
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#8fd3ff";
      g.lineWidth = 3;
      for (let x = 0; x <= s; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, s);
        g.stroke();
      }
      for (let y = 0; y <= s; y += 32) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(s, y);
        g.stroke();
      }
      // Subtle lit office floors
      g.fillStyle = "rgba(210, 244, 255, 0.22)";
      g.fillRect(4, 34, s - 8, 26);
      g.fillRect(4, 162, s - 8, 26);
    });

    // 3: Cream & Terracotta Campus Facade (CMRIT / Indiranagar)
    fillTile(3, (g, s) => {
      g.fillStyle = "#d9cbb8";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#8c332c";
      g.fillRect(0, 0, s, 26);
      g.fillRect(0, 128, s, 20);
      // Recessed classroom windows
      for (let x = 16; x < s - 16; x += 48) {
        for (let y = 38; y < s - 20; y += 64) {
          if (y > 118 && y < 152) continue;
          g.fillStyle = "#223447";
          g.fillRect(x, y, 32, 42);
          g.fillStyle = "rgba(140, 210, 255, 0.28)";
          g.fillRect(x + 3, y + 3, 12, 36);
        }
      }
    });

    // 4: Urban Commercial / Apartment Tower Facade
    fillTile(4, (g, s) => {
      g.fillStyle = "#626d7a";
      g.fillRect(0, 0, s, s);
      for (let y = 12; y < s; y += 42) {
        g.fillStyle = "#48525e";
        g.fillRect(0, y + 26, s, 8);
        for (let x = 14; x < s - 12; x += 44) {
          g.fillStyle = (x + y) % 88 === 0 ? "#fde68a" : "#1e293b";
          g.fillRect(x, y, 28, 24);
        }
      }
    });

    // 5: Bengaluru Street Shopfront / Darshini Filter Coffee
    fillTile(5, (g, s) => {
      g.fillStyle = "#e8dfd1";
      g.fillRect(0, 0, s, s);
      // Striped shop awning
      for (let x = 0; x < s; x += 32) {
        g.fillStyle = (x / 32) % 2 === 0 ? "#b91c1c" : "#facc15";
        g.fillRect(x, 60, 32, 42);
      }
      g.fillStyle = "#1f2937";
      g.fillRect(16, 110, s - 32, 130);
      g.fillStyle = "#f59e0b";
      g.font = "bold 28px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("FILTER COFFEE", s / 2, 44);
    });

    // 6: Cubbon Park Grass Turf
    fillTile(6, (g, s) => {
      g.fillStyle = "#276b37";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const px = (i * 97) % s;
        const py = (i * 53) % s;
        g.fillStyle = i % 3 === 0 ? "#318244" : "#1f572c";
        g.fillRect(px, py, 4, 4);
      }
    });

    // 7: Shimmering Lake Water
    fillTile(7, (g, s) => {
      const grad = g.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, "#0b4f78");
      grad.addColorStop(1, "#0e6794");
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "rgba(186, 230, 253, 0.25)";
      g.lineWidth = 3;
      for (let y = 20; y < s; y += 34) {
        g.beginPath();
        g.moveTo(10, y);
        g.quadraticCurveTo(s * 0.5, y - 10, s - 10, y);
        g.stroke();
      }
    });

    // 8: Realistic BMTC Volvo AC Bus Livery
    fillTile(8, (g, s) => {
      g.fillStyle = "#0369a1"; // BMTC Vajra blue
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#e2e8f0"; // Lower silver trim
      g.fillRect(0, 175, s, 81);
      g.fillStyle = "#0284c7";
      g.fillRect(0, 160, s, 16);
      // Panoramic tinted passenger windows
      g.fillStyle = "#0f172a";
      for (let x = 14; x < s - 14; x += 48) {
        g.fillRect(x, 34, 40, 86);
        g.fillStyle = "rgba(125, 211, 252, 0.22)";
        g.fillRect(x + 3, 37, 14, 80);
        g.fillStyle = "#0f172a";
      }
      g.fillStyle = "#facc15";
      g.font = "bold 24px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("BMTC VOLVO AC", s / 2, 148);
    });

    // 9: CMRIT Campus Signboard
    fillTile(9, (g, s) => {
      g.fillStyle = "#7f1d1d";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#facc15";
      g.lineWidth = 10;
      g.strokeRect(10, 10, s - 20, s - 20);
      g.fillStyle = "#ffffff";
      g.font = "bold 54px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("CMRIT", s / 2, 118);
      g.fillStyle = "#fde047";
      g.font = "bold 22px system-ui, sans-serif";
      g.fillText("BENGALURU • NAAC A++", s / 2, 168);
    });

    // 10: Intel Office Signboard
    fillTile(10, (g, s) => {
      g.fillStyle = "#003c71";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#38bdf8";
      g.lineWidth = 8;
      g.strokeRect(10, 10, s - 20, s - 20);
      g.fillStyle = "#ffffff";
      g.font = "bold 62px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("intel.", s / 2, 125);
      g.fillStyle = "#7dd3fc";
      g.font = "bold 22px system-ui, sans-serif";
      g.fillText("ORR TECH CAMPUS", s / 2, 174);
    });

    // 11: Karnataka Rajyotsava Flag
    fillTile(11, (g, s) => {
      g.fillStyle = "#facc15";
      g.fillRect(0, 0, s, s / 2);
      g.fillStyle = "#dc2626";
      g.fillRect(0, s / 2, s, s / 2);
    });

    // 12: Namma Metro Viaduct Concrete + Purple/Green Line
    fillTile(12, (g, s) => {
      g.fillStyle = "#94a3b8";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#7e22ce";
      g.fillRect(0, 96, s, 32);
      g.fillStyle = "#16a34a";
      g.fillRect(0, 128, s, 32);
    });

    // 13: Brushed Metallic Vehicle Body
    fillTile(13, (g, s) => {
      const grad = g.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#dbe4ee");
      grad.addColorStop(1, "#a9b7c6");
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    });

    // 14: Clean Neutral Tintable Tile
    fillTile(14, (g, s) => {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "rgba(0,0,0,0.08)";
      g.lineWidth = 4;
      g.strokeRect(2, 2, s - 4, s - 4);
    });

    // 15: Rooftop Concrete & Helipad
    fillTile(15, (g, s) => {
      g.fillStyle = "#475569";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#facc15";
      g.lineWidth = 10;
      g.beginPath();
      g.arc(s / 2, s / 2, 86, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#facc15";
      g.font = "bold 96px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("H", s / 2, s / 2 + 34);
    });

    // 16: CMRIT Autonomous Entrance Arch
    fillTile(16, (g, s) => {
      g.fillStyle = "#7c1d24";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#facc15";
      g.lineWidth = 10;
      g.strokeRect(10, 10, s - 20, s - 20);
      g.fillStyle = "#fef08a";
      g.fillRect(16, 26, s - 32, 6);
      g.fillStyle = "#ffffff";
      g.font = "bold 54px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("CMRIT", s / 2, 110);
      g.fillStyle = "#fde047";
      g.font = "bold 20px system-ui, sans-serif";
      g.fillText("AUTONOMOUS • NAAC A++", s / 2, 152);
      g.fillStyle = "#e2e8f0";
      g.font = "bold 16px system-ui, sans-serif";
      g.fillText("BENGALURU • EST. 2000", s / 2, 188);
    });

    // 17: CMRIT Academic Facade (Cream/Terracotta with Balconies, Pillars & Shaded Corridors)
    fillTile(17, (g, s) => {
      g.fillStyle = "#e4d8c5";
      g.fillRect(0, 0, s, s);
      // Shaded recessed corridors + terracotta slab bands
      for (let y = 0; y < s; y += 64) {
        g.fillStyle = "#923029";
        g.fillRect(0, y, s, 12);
        g.fillStyle = "#3f2e28";
        g.fillRect(10, y + 14, s - 20, 32);
        // Balcony railing & warm classroom interior glow
        g.fillStyle = "#cbd5e1";
        g.fillRect(10, y + 40, s - 20, 6);
        for (let x = 22; x < s - 18; x += 44) {
          g.fillStyle = "#fef3c7";
          g.fillRect(x, y + 18, 26, 20);
        }
      }
      // Vertical cream pillars
      g.fillStyle = "#d4c3aa";
      for (let x = 0; x <= s; x += 64) {
        g.fillRect(x - 6, 0, 12, s);
      }
    });

    // 18: Intel ORR Glass Facade (Dark-Blue Curtain Wall + "intel." Branding & Lit Lab Floors)
    fillTile(18, (g, s) => {
      const grad = g.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, "#0b2742");
      grad.addColorStop(0.5, "#12426e");
      grad.addColorStop(1, "#071b30");
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
      // Lit lab floors
      g.fillStyle = "rgba(125, 211, 252, 0.28)";
      g.fillRect(0, 66, s, 28);
      g.fillRect(0, 162, s, 28);
      g.strokeStyle = "#38bdf8";
      g.lineWidth = 2;
      for (let x = 0; x <= s; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, s);
        g.stroke();
      }
      for (let y = 0; y <= s; y += 32) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(s, y);
        g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,0.85)";
      g.font = "bold 36px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("intel.", s / 2, 52);
    });

    // 19: Solar Panel Array
    fillTile(19, (g, s) => {
      g.fillStyle = "#0f1e36";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#60a5fa";
      g.lineWidth = 2;
      for (let x = 0; x <= s; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, s);
        g.stroke();
      }
      for (let y = 0; y <= s; y += 32) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(s, y);
        g.stroke();
      }
      g.strokeStyle = "#cbd5e1";
      g.lineWidth = 6;
      g.strokeRect(3, 3, s - 6, s - 6);
    });

    // 20: Basketball / Sports Court (Terracotta & Blue Markings)
    fillTile(20, (g, s) => {
      g.fillStyle = "#b44d38";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#1d4ed8";
      g.fillRect(28, 28, s - 56, s - 56);
      g.strokeStyle = "#f8fafc";
      g.lineWidth = 5;
      g.strokeRect(28, 28, s - 56, s - 56);
      g.beginPath();
      g.moveTo(28, s / 2);
      g.lineTo(s - 28, s / 2);
      g.stroke();
      g.beginPath();
      g.arc(s / 2, s / 2, 34, 0, Math.PI * 2);
      g.stroke();
    });

    // 21: Night-Lit Commercial Tower (Dark Facade with Glowing Warm/Cyan Windows)
    fillTile(21, (g, s) => {
      g.fillStyle = "#111827";
      g.fillRect(0, 0, s, s);
      for (let y = 14; y < s - 10; y += 34) {
        for (let x = 14; x < s - 14; x += 38) {
          const seed = (x * 13 + y * 7) % 5;
          g.fillStyle = seed === 0 ? "#fde047" : seed === 1 ? "#38bdf8" : seed === 2 ? "#fed7aa" : "#1f2937";
          g.fillRect(x, y, 24, 18);
        }
      }
    });

    // 22: Bengaluru Civic Billboard
    fillTile(22, (g, s) => {
      const grad = g.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, "#0c4a6e");
      grad.addColorStop(1, "#065f46");
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#facc15";
      g.lineWidth = 8;
      g.strokeRect(8, 8, s - 16, s - 16);
      g.fillStyle = "#ffffff";
      g.font = "bold 24px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("NAMMA BENGALURU", s / 2, 74);
      g.fillStyle = "#4ade80";
      g.font = "bold 26px system-ui, sans-serif";
      g.fillText("SMART & GREEN", s / 2, 122);
      g.fillStyle = "#7dd3fc";
      g.font = "bold 17px system-ui, sans-serif";
      g.fillText("POWERED BY INTEL OPENVINO", s / 2, 184);
    });

    return c;
  }

  function createGLTexture(gl) {
    const atlas = drawAtlasCanvas();
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  return { COLS, ROWS, createGLTexture };
})();
