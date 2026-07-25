/**
 * TC-SEN — extreme industrial geometry (Three.js r128)
 * Every part is a pickable Group with mechanical micro-detail for product-keynote presentation.
 */
(function (global) {
  "use strict";

  function PartsFactory(THREE, mats) {
    var R = 0.62;
    var TAU = Math.PI * 2;

    function shadow(m) {
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }

    function cyl(rt, rb, h, material, seg) {
      return shadow(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 64), material));
    }

    function box(w, h, d, material) {
      return shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material));
    }

    function sphere(r, material, w, h) {
      return shadow(new THREE.Mesh(new THREE.SphereGeometry(r, w || 28, h || 28), material));
    }

    function torus(r, t, material, rs, ts) {
      return shadow(new THREE.Mesh(new THREE.TorusGeometry(r, t, rs || 18, ts || 64), material));
    }

    function cloneMat(base, overrides) {
      var m = base.clone();
      if (overrides) Object.keys(overrides).forEach(function (k) { m[k] = overrides[k]; });
      return m;
    }

    /* ——— 316 SS auger tip: continuous helix + hex socket ——— */
    function buildTip() {
      var g = new THREE.Group();

      var body = shadow(new THREE.Mesh(new THREE.ConeGeometry(R * 0.98, 1.18, 72), mats.steel));
      body.rotation.x = Math.PI;
      g.add(body);

      /* three continuous helical flutes */
      for (var f = 0; f < 3; f++) {
        for (var s = 0; s < 28; s++) {
          var t = s / 27;
          var y = -0.48 + t * 1.02;
          var ang = f * (TAU / 3) + t * Math.PI * 2.05;
          var rad = R * (0.94 - t * 0.58);
          var blade = box(0.055, 0.075, 0.155, mats.steelDark);
          blade.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
          blade.rotation.y = -ang;
          blade.rotation.z = 0.42;
          blade.rotation.x = 0.12;
          g.add(blade);
        }
      }

      /* cutting edge polish band */
      for (var e = 0; e < 12; e++) {
        var ea = (e / 12) * TAU;
        var edge = box(0.04, 0.06, 0.08, mats.steelBright);
        edge.position.set(Math.cos(ea) * R * 0.72, -0.35, Math.sin(ea) * R * 0.72);
        edge.rotation.y = -ea;
        g.add(edge);
      }

      var point = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 28), mats.steelBright));
      point.rotation.x = Math.PI;
      point.position.y = -0.64;
      g.add(point);

      /* weld fillet + hex drive recess */
      var fillet = cyl(R * 0.88, R * 0.96, 0.09, mats.steel, 56);
      fillet.position.y = 0.54;
      g.add(fillet);

      var hex = box(0.22, 0.08, 0.22, mats.steelDark);
      hex.position.y = 0.58;
      g.add(hex);

      /* laser etch tick marks on shoulder */
      for (var tick = 0; tick < 8; tick++) {
        var ta = (tick / 8) * TAU;
        var mark = box(0.02, 0.04, 0.01, mats.steelDark);
        mark.position.set(Math.cos(ta) * R * 0.9, 0.5, Math.sin(ta) * R * 0.9);
        mark.rotation.y = -ta;
        g.add(mark);
      }
      return g;
    }

    /* ——— Probe shaft: mold seams, depth rings, cable channel ——— */
    function buildShaft() {
      var g = new THREE.Group();
      g.add(cyl(R, R, 2.55, mats.nylon, 80));

      for (var i = 0; i < 5; i++) {
        var seam = cyl(R * 1.018, R * 1.018, 0.016, mats.nylonDark, 56);
        seam.position.y = -1.05 + i * 0.52;
        g.add(seam);
      }

      /* depth graduation bands (10 / 25 / 40 cm marks) */
      var depths = [-0.85, -0.15, 0.55];
      depths.forEach(function (y, di) {
        var band = cyl(R * 1.03, R * 1.03, 0.028, mats.steelDark, 48);
        band.position.y = y;
        g.add(band);
        for (var m = 0; m < 4; m++) {
          var ma = (m / 4) * TAU + di * 0.1;
          var notch = box(0.03, 0.05, 0.02, mats.silver);
          notch.position.set(Math.cos(ma) * R * 1.03, y, Math.sin(ma) * R * 1.03);
          notch.rotation.y = -ma;
          g.add(notch);
        }
      });

      /* mold parting line */
      var partLine = box(0.01, 2.45, R * 2.04, mats.nylonDark);
      partLine.position.x = R * 0.995;
      g.add(partLine);

      /* internal cable channel ridge */
      var channel = box(0.08, 2.2, 0.04, mats.nylonDark);
      channel.position.set(-R * 0.85, 0, 0);
      g.add(channel);

      var lipT = cyl(R * 0.95, R, 0.07, mats.nylon, 56);
      lipT.position.y = 1.25;
      g.add(lipT);
      var lipB = cyl(R, R * 0.95, 0.07, mats.nylon, 56);
      lipB.position.y = -1.25;
      g.add(lipB);

      /* threaded insert suggestion at top */
      for (var th = 0; th < 4; th++) {
        var thr = cyl(R * 0.92, R * 0.92, 0.02, mats.steelDark, 40);
        thr.position.y = 1.15 - th * 0.045;
        g.add(thr);
      }
      return g;
    }

    /* ——— Capacitance VWC ring ——— */
    function buildRing() {
      var g = new THREE.Group();
      g.add(cyl(R * 1.12, R * 1.12, 0.28, mats.ring, 72));

      /* dual electrode rings */
      var eTop = cyl(R * 1.125, R * 1.125, 0.04, mats.copper, 64);
      eTop.position.y = 0.09;
      g.add(eTop);
      var eBot = cyl(R * 1.125, R * 1.125, 0.04, mats.copper, 64);
      eBot.position.y = -0.09;
      g.add(eBot);

      for (var i = 0; i < 12; i++) {
        var a = (i / 12) * TAU;
        var slot = box(0.07, 0.16, 0.035, mats.gold);
        slot.position.set(Math.cos(a) * R * 1.125, 0, Math.sin(a) * R * 1.125);
        slot.rotation.y = -a;
        g.add(slot);
      }

      for (var j = 0; j < 8; j++) {
        var a2 = (j / 8) * TAU + 0.15;
        var bead = sphere(0.042, mats.gold, 14, 14);
        bead.position.set(Math.cos(a2) * R * 1.13, 0.12, Math.sin(a2) * R * 1.13);
        g.add(bead);
      }

      var inner = cyl(R * 0.9, R * 0.9, 0.22, mats.nylonDark, 56);
      g.add(inner);

      /* flex ribbon stub into shaft */
      var flex = box(0.1, 0.2, 0.018, mats.gold);
      flex.position.set(0, 0, -R * 0.75);
      g.add(flex);

      /* guard electrode lip */
      var guard = cyl(R * 1.14, R * 1.14, 0.02, mats.silver, 48);
      guard.position.y = 0;
      g.add(guard);
      return g;
    }

    /* ——— NDIR + VIS-NIR optics ——— */
    function buildOptics() {
      var g = new THREE.Group();
      g.add(cyl(R * 0.98, R * 0.98, 0.88, mats.opticsBody, 72));

      /* Senseair-style sample chamber */
      var chamber = cyl(0.26, 0.26, 0.42, mats.nylonDark, 40);
      chamber.rotation.z = Math.PI / 2;
      chamber.position.set(0, 0.05, R * 0.35);
      g.add(chamber);

      var winFrame = cyl(0.2, 0.2, 0.05, mats.steelDark, 36);
      winFrame.rotation.x = Math.PI / 2;
      winFrame.position.set(0, 0.08, R * 0.92);
      g.add(winFrame);
      var winGlass = cyl(0.16, 0.16, 0.035, mats.glass, 36);
      winGlass.rotation.x = Math.PI / 2;
      winGlass.position.set(0, 0.08, R * 0.96);
      g.add(winGlass);

      /* IR lamp + thermopile */
      var src = box(0.13, 0.13, 0.11, mats.chip);
      src.position.set(-0.26, -0.08, R * 0.5);
      g.add(src);
      var srcLens = cyl(0.05, 0.05, 0.03, mats.sapphire, 16);
      srcLens.rotation.x = Math.PI / 2;
      srcLens.position.set(-0.26, -0.08, R * 0.58);
      g.add(srcLens);

      var det = box(0.13, 0.13, 0.11, mats.chip);
      det.position.set(0.26, -0.08, R * 0.5);
      g.add(det);

      /* AS7265x triad packages */
      var triad = [
        { x: -0.18, y: 0.22, m: mats.filterR },
        { x: 0, y: 0.28, m: mats.filterG },
        { x: 0.18, y: 0.22, m: mats.filterB }
      ];
      triad.forEach(function (t) {
        var pkg = box(0.14, 0.1, 0.06, mats.chip);
        pkg.position.set(t.x, t.y, 0.15);
        g.add(pkg);
        var lens = cyl(0.04, 0.04, 0.03, t.m, 16);
        lens.position.set(t.x, t.y + 0.06, 0.15);
        g.add(lens);
      });

      /* dichroic filter stack */
      [
        { y: 0.32, c: mats.filterR, r: 0.3 },
        { y: 0.38, c: mats.filterG, r: 0.26 },
        { y: 0.44, c: mats.filterB, r: 0.22 }
      ].forEach(function (s) {
        var disc = cyl(s.r, s.r, 0.04, s.c, 36);
        disc.position.y = s.y;
        g.add(disc);
      });

      var sap = cyl(0.2, 0.2, 0.045, mats.sapphire, 36);
      sap.position.y = 0.5;
      g.add(sap);

      /* retaining ring */
      var retain = torus(0.22, 0.018, mats.steel, 10, 40);
      retain.rotation.x = Math.PI / 2;
      retain.position.y = 0.52;
      g.add(retain);

      var flex = box(0.11, 0.4, 0.018, mats.gold);
      flex.position.set(R * 0.72, 0, 0);
      g.add(flex);

      /* mounting ears */
      for (var ear = 0; ear < 2; ear++) {
        var e = box(0.12, 0.06, 0.08, mats.steelDark);
        e.position.set(ear === 0 ? -R * 0.85 : R * 0.85, -0.35, 0);
        g.add(e);
      }
      return g;
    }

    /* ——— Viton O-ring ——— */
    function buildOring() {
      var g = new THREE.Group();
      var ring = torus(R * 1.18, 0.058, mats.oring, 16, 72);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      /* mold flash parting hint */
      var flash = torus(R * 1.18, 0.012, mats.nylonDark, 8, 48);
      flash.rotation.x = Math.PI / 2;
      flash.position.y = 0.02;
      g.add(flash);
      return g;
    }

    /* ——— Steel sealing collar ——— */
    function buildCollar() {
      var g = new THREE.Group();
      g.add(cyl(R * 1.36, R * 1.36, 0.88, mats.steel, 80));

      var topC = cyl(R * 1.3, R * 1.36, 0.07, mats.steelBright, 56);
      topC.position.y = 0.45;
      g.add(topC);
      var botC = cyl(R * 1.36, R * 1.3, 0.07, mats.steelBright, 56);
      botC.position.y = -0.45;
      g.add(botC);

      /* diamond knurl */
      for (var i = 0; i < 48; i++) {
        var a = (i / 48) * TAU;
        var kn = box(0.028, 0.32, 0.035, mats.steelDark);
        kn.position.set(Math.cos(a) * R * 1.368, 0, Math.sin(a) * R * 1.368);
        kn.rotation.y = -a;
        g.add(kn);
        if (i % 2 === 0) {
          var kn2 = box(0.028, 0.22, 0.03, mats.steelDark);
          kn2.position.set(Math.cos(a + 0.05) * R * 1.37, 0.08, Math.sin(a + 0.05) * R * 1.37);
          kn2.rotation.y = -a;
          g.add(kn2);
        }
      }

      /* O-ring grooves */
      [-0.28, 0.28].forEach(function (y) {
        var groove = cyl(R * 1.28, R * 1.28, 0.06, mats.steelDark, 56);
        groove.position.y = y;
        g.add(groove);
      });

      /* hex wrench flats */
      for (var h = 0; h < 6; h++) {
        var ha = (h / 6) * TAU;
        var flat = box(0.35, 0.5, 0.04, mats.steelBright);
        flat.position.set(Math.cos(ha) * R * 1.34, 0, Math.sin(ha) * R * 1.34);
        flat.rotation.y = -ha;
        g.add(flat);
      }

      /* laser-etched ring */
      var etch = cyl(R * 1.375, R * 1.375, 0.015, mats.steelDark, 56);
      etch.position.y = 0.12;
      g.add(etch);
      return g;
    }

    /* ——— Li-SOCl₂ primary ——— */
    function buildBattery() {
      var g = new THREE.Group();
      g.add(cyl(0.3, 0.3, 1.18, mats.battery, 56));

      var label = cyl(0.308, 0.308, 0.58, mats.batteryLabel, 56);
      label.position.y = 0.08;
      g.add(label);

      /* brand / chemistry stripes */
      var stripe1 = cyl(0.31, 0.31, 0.06, mats.warning, 40);
      stripe1.position.y = 0.32;
      g.add(stripe1);
      var stripe2 = cyl(0.31, 0.31, 0.04, mats.ring, 40);
      stripe2.position.y = -0.12;
      g.add(stripe2);

      var plus = cyl(0.22, 0.22, 0.055, mats.steelBright, 36);
      plus.position.y = 0.62;
      g.add(plus);
      var plusBump = cyl(0.095, 0.095, 0.045, mats.steel, 24);
      plusBump.position.y = 0.68;
      g.add(plusBump);
      /* + emboss cross */
      var crossH = box(0.08, 0.02, 0.02, mats.steelDark);
      crossH.position.y = 0.71;
      g.add(crossH);
      var crossV = box(0.02, 0.02, 0.08, mats.steelDark);
      crossV.position.y = 0.71;
      g.add(crossV);

      var crimp = cyl(0.305, 0.29, 0.08, mats.steelDark, 40);
      crimp.position.y = -0.52;
      g.add(crimp);
      var minus = cyl(0.27, 0.27, 0.045, mats.steelDark, 36);
      minus.position.y = -0.6;
      g.add(minus);

      /* insulation washer */
      var wash = cyl(0.28, 0.28, 0.02, mats.nylonDark, 32);
      wash.position.y = 0.55;
      g.add(wash);
      return g;
    }

    /* ——— Main PCB ——— */
    function buildPcb() {
      var g = new THREE.Group();
      var board = box(0.86, 1.28, 0.065, mats.pcb);
      g.add(board);

      /* copper pour edge */
      var edge = box(0.88, 1.3, 0.018, mats.copper);
      edge.position.z = -0.038;
      g.add(edge);

      /* mounting holes */
      [[-0.36, 0.55], [0.36, 0.55], [-0.36, -0.55], [0.36, -0.55]].forEach(function (p) {
        var hole = cyl(0.035, 0.035, 0.08, mats.steelDark, 12);
        hole.position.set(p[0], p[1], 0);
        g.add(hole);
        var annular = cyl(0.05, 0.05, 0.02, mats.gold, 14);
        annular.position.set(p[0], p[1], 0.04);
        g.add(annular);
      });

      var mcu = box(0.34, 0.34, 0.1, mats.chip);
      mcu.position.set(0.06, 0.25, 0.09);
      g.add(mcu);
      /* QFN pin fanout */
      for (var side = 0; side < 4; side++) {
        for (var p = 0; p < 10; p++) {
          var pin = box(0.02, 0.045, 0.015, mats.gold);
          var off = -0.18 + p * 0.04;
          if (side === 0) pin.position.set(off, 0.08, 0.09);
          if (side === 1) pin.position.set(off, 0.42, 0.09);
          if (side === 2) pin.position.set(-0.12, 0.1 + p * 0.035, 0.09);
          if (side === 3) pin.position.set(0.24, 0.1 + p * 0.035, 0.09);
          g.add(pin);
        }
      }

      var xtal = box(0.2, 0.12, 0.07, mats.steelBright);
      xtal.position.set(-0.26, 0.38, 0.07);
      g.add(xtal);

      for (var c = 0; c < 10; c++) {
        var cap = cyl(0.032, 0.032, 0.055, mats.chip, 12);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(-0.3 + (c % 5) * 0.1, -0.12 - Math.floor(c / 5) * 0.16, 0.075);
        g.add(cap);
      }

      /* 0402 resistors as tiny bars */
      for (var r = 0; r < 8; r++) {
        var res = box(0.06, 0.025, 0.02, mats.nylonDark);
        res.position.set(0.2 + (r % 4) * 0.08, -0.05 - Math.floor(r / 4) * 0.12, 0.05);
        g.add(res);
      }

      var flash = box(0.24, 0.15, 0.06, mats.chip);
      flash.position.set(0.2, -0.28, 0.07);
      g.add(flash);

      var ldo = box(0.16, 0.1, 0.05, mats.chip);
      ldo.position.set(-0.22, -0.28, 0.06);
      g.add(ldo);

      for (var t = 0; t < 12; t++) {
        var pad = cyl(0.025, 0.025, 0.018, mats.gold, 12);
        pad.position.set(-0.32 + (t % 6) * 0.13, -0.5, 0.045);
        g.add(pad);
      }

      /* routed copper traces */
      for (var tr = 0; tr < 8; tr++) {
        var trace = box(0.012, 0.6 - tr * 0.04, 0.008, mats.copper);
        trace.position.set(-0.34 + tr * 0.07, 0.02, 0.04);
        g.add(trace);
      }
      for (var tr2 = 0; tr2 < 4; tr2++) {
        var htrace = box(0.45, 0.01, 0.008, mats.copper);
        htrace.position.set(0, -0.35 + tr2 * 0.1, 0.04);
        g.add(htrace);
      }

      var jst = box(0.3, 0.13, 0.11, mats.nylonDark);
      jst.position.set(0, 0.55, 0.09);
      g.add(jst);
      for (var pin2 = 0; pin2 < 5; pin2++) {
        var gp = box(0.028, 0.055, 0.028, mats.gold);
        gp.position.set(-0.1 + pin2 * 0.05, 0.62, 0.09);
        g.add(gp);
      }

      for (var v = 0; v < 16; v++) {
        var via = cyl(0.01, 0.01, 0.075, mats.copper, 8);
        via.position.set(-0.32 + (v % 4) * 0.21, -0.38 + Math.floor(v / 4) * 0.22, 0);
        g.add(via);
      }

      /* silkscreen reference mark */
      var silk = box(0.15, 0.04, 0.005, mats.batteryLabel);
      silk.position.set(0.25, 0.48, 0.04);
      g.add(silk);
      return g;
    }

    /* ——— SX1262 radio ——— */
    function buildRadio() {
      var g = new THREE.Group();
      var base = box(0.66, 0.44, 0.055, mats.pcb);
      g.add(base);

      var can = box(0.52, 0.34, 0.13, mats.steel);
      can.position.z = 0.095;
      g.add(can);
      /* folded shield flanges */
      [[0, 0.18], [0, -0.18], [0.27, 0], [-0.27, 0]].forEach(function (f, i) {
        var fl = box(i < 2 ? 0.52 : 0.04, i < 2 ? 0.04 : 0.34, 0.04, mats.steelDark);
        fl.position.set(f[0], f[1], 0.04);
        g.add(fl);
      });

      for (var i = 0; i < 4; i++) {
        for (var j = 0; j < 3; j++) {
          var hole = cyl(0.022, 0.022, 0.15, mats.steelDark, 10);
          hole.rotation.x = Math.PI / 2;
          hole.position.set(-0.15 + i * 0.1, -0.08 + j * 0.08, 0.1);
          g.add(hole);
        }
      }

      for (var m = 0; m < 5; m++) {
        var mp = box(0.045, 0.045, 0.018, mats.gold);
        mp.position.set(-0.22 + m * 0.1, -0.17, 0.045);
        g.add(mp);
      }

      var ufl = cyl(0.055, 0.055, 0.04, mats.gold, 18);
      ufl.position.set(0.24, 0.12, 0.08);
      g.add(ufl);
      var uflPin = cyl(0.02, 0.02, 0.06, mats.steel, 10);
      uflPin.position.set(0.24, 0.12, 0.12);
      g.add(uflPin);

      var bar = box(0.22, 0.035, 0.01, mats.chip);
      bar.position.set(0, 0.08, 0.165);
      g.add(bar);

      /* SAW filter package */
      var saw = box(0.12, 0.08, 0.04, mats.chip);
      saw.position.set(-0.2, 0.1, 0.05);
      g.add(saw);
      return g;
    }

    /* ——— Anodized housing ——— */
    function buildHousing() {
      var g = new THREE.Group();
      g.add(cyl(R * 1.42, R * 1.42, 2.08, mats.anodized, 80));

      /* external thread */
      for (var i = 0; i < 7; i++) {
        var th = cyl(R * 1.438, R * 1.438, 0.022, mats.anodizedDark, 56);
        th.position.y = 0.82 - i * 0.055;
        g.add(th);
      }

      /* LED aperture with bezel */
      var aperOuter = cyl(0.15, 0.15, 0.045, mats.steelDark, 28);
      aperOuter.rotation.x = Math.PI / 2;
      aperOuter.position.set(0, 0.38, R * 1.42);
      g.add(aperOuter);
      var aperBezel = torus(0.12, 0.02, mats.steel, 10, 28);
      aperBezel.rotation.y = Math.PI / 2;
      aperBezel.position.set(0, 0.38, R * 1.43);
      g.add(aperBezel);
      var aperInner = cyl(0.085, 0.085, 0.05, mats.glassDark, 24);
      aperInner.rotation.x = Math.PI / 2;
      aperInner.position.set(0, 0.38, R * 1.45);
      g.add(aperInner);

      /* laser brand groove */
      var brand = cyl(R * 1.428, R * 1.428, 0.018, mats.anodizedDark, 56);
      brand.position.y = -0.5;
      g.add(brand);

      var flange = cyl(R * 1.5, R * 1.42, 0.11, mats.anodizedDark, 56);
      flange.position.y = -1.02;
      g.add(flange);

      /* Gore-Tex vent */
      var vent = sphere(0.055, mats.anodizedDark, 14, 14);
      vent.position.set(R * 1.4, -0.15, 0);
      g.add(vent);
      var ventMesh = cyl(0.04, 0.04, 0.02, mats.nylonDark, 12);
      ventMesh.rotation.z = Math.PI / 2;
      ventMesh.position.set(R * 1.42, -0.15, 0);
      g.add(ventMesh);

      /* cable gland boss */
      var gland = cyl(0.12, 0.14, 0.12, mats.anodizedDark, 24);
      gland.rotation.z = Math.PI / 2;
      gland.position.set(-R * 1.35, 0.6, 0);
      g.add(gland);

      /* internal bay lip (visible when exploded) */
      var lip = cyl(R * 1.28, R * 1.28, 0.04, mats.anodizedDark, 48);
      lip.position.y = 0.9;
      g.add(lip);
      return g;
    }

    /* ——— Status LED ——— */
    function buildLed() {
      var g = new THREE.Group();
      var dome = sphere(0.1, mats.led, 28, 28);
      g.add(dome);
      /* epoxy fillet */
      var fillet = cyl(0.09, 0.11, 0.03, mats.glass, 20);
      fillet.position.y = -0.06;
      g.add(fillet);
      var base = cyl(0.085, 0.105, 0.04, mats.chip, 18);
      base.position.y = -0.09;
      g.add(base);
      var l1 = cyl(0.011, 0.011, 0.2, mats.steel, 8);
      l1.position.set(-0.032, -0.18, 0);
      g.add(l1);
      var l2 = cyl(0.011, 0.011, 0.24, mats.steel, 8);
      l2.position.set(0.032, -0.2, 0);
      g.add(l2);
      return g;
    }

    /* ——— Solar cell ——— */
    function buildSolar() {
      var g = new THREE.Group();
      g.add(cyl(R * 1.44, R * 1.44, 0.16, mats.solar, 72));

      var rim = cyl(R * 1.5, R * 1.5, 0.04, mats.steel, 56);
      rim.position.y = 0.1;
      g.add(rim);

      /* monocrystalline cell segments */
      for (var seg = 0; seg < 8; seg++) {
        var a0 = (seg / 8) * TAU;
        var wedge = box(R * 1.15, 0.012, 0.28, mats.silver);
        wedge.position.set(Math.cos(a0 + 0.4) * R * 0.55, 0.1, Math.sin(a0 + 0.4) * R * 0.55);
        wedge.rotation.y = -a0;
        g.add(wedge);
      }

      /* finger busbars */
      for (var i = -3; i <= 3; i++) {
        var bar = box(0.01, 0.01, R * 2.55, mats.silver);
        bar.position.set(i * 0.16, 0.105, 0);
        g.add(bar);
      }
      for (var j = -3; j <= 3; j++) {
        var bar2 = box(R * 2.55, 0.01, 0.01, mats.silver);
        bar2.position.set(0, 0.105, j * 0.16);
        g.add(bar2);
      }

      var epoxy = cyl(R * 1.46, R * 1.46, 0.018, mats.glass, 56);
      epoxy.position.y = 0.12;
      g.add(epoxy);

      /* tab leads */
      var tab = box(0.08, 0.02, 0.2, mats.copper);
      tab.position.set(0, 0.08, R * 1.2);
      g.add(tab);
      return g;
    }

    /* ——— LoRa whip ——— */
    function buildAntenna() {
      var g = new THREE.Group();

      /* SMA body with threads */
      var sma = cyl(0.1, 0.115, 0.2, mats.steel, 28);
      sma.position.y = -0.58;
      g.add(sma);
      for (var t = 0; t < 5; t++) {
        var thr = cyl(0.118, 0.118, 0.015, mats.steelDark, 24);
        thr.position.y = -0.66 + t * 0.03;
        g.add(thr);
      }

      /* spring coils */
      for (var i = 0; i < 10; i++) {
        var coil = torus(0.068, 0.011, mats.steelDark, 8, 28);
        coil.position.y = -0.44 + i * 0.035;
        g.add(coil);
      }

      g.add(cyl(0.042, 0.035, 1.2, mats.nylonDark, 24));

      var tip = sphere(0.065, mats.chip, 16, 16);
      tip.position.y = 0.65;
      g.add(tip);

      var band1 = cyl(0.052, 0.052, 0.09, mats.oring, 18);
      band1.position.y = -0.12;
      g.add(band1);
      var band2 = cyl(0.048, 0.048, 0.07, mats.oring, 18);
      band2.position.y = 0.28;
      g.add(band2);

      /* strain relief boot */
      var boot = cyl(0.09, 0.055, 0.12, mats.nylon, 20);
      boot.position.y = -0.48;
      g.add(boot);
      return g;
    }

    return {
      R: R,
      tip: buildTip,
      shaft: buildShaft,
      ring: buildRing,
      optics: buildOptics,
      oring: buildOring,
      collar: buildCollar,
      battery: buildBattery,
      pcb: buildPcb,
      radio: buildRadio,
      housing: buildHousing,
      led: buildLed,
      solar: buildSolar,
      antenna: buildAntenna,
      cloneMat: cloneMat
    };
  }

  global.TCSENParts = { create: PartsFactory };
})(typeof window !== "undefined" ? window : this);
