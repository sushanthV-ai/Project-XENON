/**
 * Realistic Condensed Bengaluru World (5200 x 3800)
 * Includes detailed Intel India ORR Campus, CMRIT Replica, Cubbon Park, Bellandur Lake,
 * Namma Metro Viaduct, Civic Billboards, and per-chapter atmospheric lighting presets.
 */
window.XenonWorld = (() => {
  const WORLD_W = 5200;
  const WORLD_H = 3800;
  const ROADS_X = [320, 1120, 1920, 2720, 3520, 4480];
  const ROADS_Y = [320, 1020, 1720, 2420, 3120];
  const ROAD_W = 92;

  const CHAPTER_LIGHTING = {
    1: {
      // Bright morning rush-hour sun
      sunDir: [0.58, 0.72, 0.38],
      sunColor: [1.0, 0.96, 0.88],
      ambientSky: [0.46, 0.56, 0.72],
      ambientGround: [0.28, 0.30, 0.34],
      fogColor: [0.62, 0.80, 0.96],
      clearColor: [0.62, 0.80, 0.96],
      nightFactor: 0.0,
    },
    2: {
      // Warm golden mid-day Bengaluru sky
      sunDir: [0.40, 0.88, 0.25],
      sunColor: [1.0, 0.95, 0.84],
      ambientSky: [0.48, 0.54, 0.68],
      ambientGround: [0.30, 0.29, 0.28],
      fogColor: [0.66, 0.82, 0.95],
      clearColor: [0.66, 0.82, 0.95],
      nightFactor: 0.0,
    },
    3: {
      // Dark overcast monsoon storm
      sunDir: [0.25, 0.80, 0.45],
      sunColor: [0.62, 0.70, 0.82],
      ambientSky: [0.24, 0.30, 0.40],
      ambientGround: [0.16, 0.19, 0.24],
      fogColor: [0.22, 0.29, 0.38],
      clearColor: [0.22, 0.29, 0.38],
      nightFactor: 0.15,
    },
    4: {
      // Crisp afternoon sun with warm haze
      sunDir: [-0.45, 0.76, 0.46],
      sunColor: [1.0, 0.88, 0.72],
      ambientSky: [0.48, 0.46, 0.54],
      ambientGround: [0.30, 0.26, 0.24],
      fogColor: [0.76, 0.74, 0.78],
      clearColor: [0.76, 0.74, 0.78],
      nightFactor: 0.0,
    },
    5: {
      // Deep twilight/night sky with glowing windows & streetlamps
      sunDir: [0.2, 0.85, -0.35],
      sunColor: [0.34, 0.44, 0.68],
      ambientSky: [0.12, 0.16, 0.28],
      ambientGround: [0.08, 0.09, 0.14],
      fogColor: [0.05, 0.08, 0.16],
      clearColor: [0.05, 0.08, 0.16],
      nightFactor: 1.0,
    },
  };

  const LANDMARKS = [
    { name: "YESHWANTHPUR", x: 320, y: 320 },
    { name: "MALLESHWARAM", x: 1120, y: 320 },
    { name: "HEBBAL", x: 2720, y: 320 },
    { name: "MAJESTIC", x: 320, y: 1020 },
    { name: "CUBBON PARK", x: 1520, y: 1370 },
    { name: "MG ROAD", x: 1920, y: 1020 },
    { name: "INDIRANAGAR", x: 2320, y: 1020 },
    { name: "INTEL OFFICE (ORR)", x: 3120, y: 1220 },
    { name: "CMRIT CAMPUS", x: 4000, y: 1220 },
    { name: "WHITEFIELD", x: 4480, y: 1020 },
    { name: "KR MARKET", x: 320, y: 1720 },
    { name: "JAYANAGAR", x: 1120, y: 2420 },
    { name: "KORAMANGALA", x: 1920, y: 1720 },
    { name: "SILK BOARD", x: 1920, y: 2420 },
    { name: "BELLANDUR LAKE", x: 3120, y: 2070 },
    { name: "ELECTRONIC CITY", x: 2720, y: 3120 },
  ];

  const CHAPTER_DATA = {
    1: {
      title: "Chapter 1: Silk Board Gridlock",
      role: "Bengaluru Traffic Police",
      timeOfDay: "08:30 AM • Morning Rush",
      storyHook: "Silk Board & ORR are deadlocked. Hop on your patrol bike and restore traffic flow!",
      speaker: "Inspector Kavya (BTP Control)",
      avatar: "BTP",
      dispatchStart: "Unit 104, Silk Board & ORR are at 85% gridlock! Direct traffic at all 4 junctions ASAP.",
      vehicleName: "Traffic Police Patrol Bike",
      bodyColor: [0.95, 0.96, 0.98],
      accentColor: [0.88, 0.16, 0.16],
      vw: 8,
      vh: 6,
      vl: 16,
      maxSpeed: 315,
      mass: 0.75,
      spawn: { x: 1920, y: 2220 },
      actionVerb: "Direct Traffic & Clear Gridlock",
      workLabel: "Clearing Silk Board Gridlock...",
      objectives: [
        { x: 1920, y: 2420, label: "Silk Board Jn" },
        { x: 1120, y: 2420, label: "BTM Layout" },
        { x: 2720, y: 2420, label: "HSR Sector 2" },
        { x: 1920, y: 1720, label: "Koramangala Sony" },
      ],
    },
    2: {
      title: "Chapter 2: Majestic to Whitefield",
      role: "BMTC Volvo Bus Driver",
      timeOfDay: "12:15 PM • Golden Mid-Day",
      storyHook: "Techies and students are waiting from Majestic to Whitefield. Run the Vajra AC express!",
      speaker: "Depot Chief Ramesh (BMTC)",
      avatar: "BMTC",
      dispatchStart: "Vajra-335E cleared for departure! Board Majestic commuters and run past Intel ORR & CMRIT.",
      vehicleName: "BMTC Volvo AC Bus",
      bodyColor: [0.05, 0.45, 0.78],
      accentColor: [0.88, 0.94, 0.99],
      vw: 15,
      vh: 15,
      vl: 42,
      maxSpeed: 260,
      mass: 2.6,
      spawn: { x: 320, y: 1220 },
      actionVerb: "Open Bus Doors & Board Passengers",
      workLabel: "Boarding BMTC Commuters...",
      objectives: [
        { x: 320, y: 1020, label: "Majestic Stand" },
        { x: 2720, y: 1020, label: "Intel Office Stop" },
        { x: 3520, y: 1020, label: "CMRIT Campus Gate" },
        { x: 4480, y: 1020, label: "Whitefield Depot" },
      ],
    },
    3: {
      title: "Chapter 3: Bellandur Monsoon Rescue",
      role: "BBMP Flood Responder",
      timeOfDay: "04:40 PM • Monsoon Storm",
      storyHook: "A sudden cloudburst hit Bellandur! Smart storm drains are choked and roads are flooding.",
      speaker: "Dr. Meera (BBMP Disaster Cell)",
      avatar: "BBMP",
      dispatchStart: "Cloudburst alert over Bellandur! Deploy your 4x4, pump flooded drains, and clear underpasses.",
      vehicleName: "BBMP Flood Rescue 4x4",
      bodyColor: [0.94, 0.56, 0.08],
      accentColor: [0.99, 0.92, 0.46],
      vw: 13,
      vh: 10,
      vl: 25,
      maxSpeed: 280,
      mass: 1.5,
      spawn: { x: 2720, y: 1920 },
      actionVerb: "Operate Storm Drain Pump",
      workLabel: "Pumping Floodwater & Rescuing...",
      objectives: [
        { x: 2720, y: 1720, label: "Bellandur Gate" },
        { x: 3520, y: 1720, label: "Ecospace Drain" },
        { x: 3520, y: 2420, label: "Sarjapur Underpass" },
        { x: 1920, y: 1720, label: "Ejipura Canal" },
      ],
    },
    4: {
      title: "Chapter 4: Cauvery Smart Grid",
      role: "BWSSB Water Engineer",
      timeOfDay: "05:55 PM • Crisp Evening",
      storyHook: "Cauvery pipeline pressure dropped across North and South wards. Seal leaks and restore supply!",
      speaker: "Chief Eng. Arjun (BWSSB)",
      avatar: "BWSSB",
      dispatchStart: "Critical pressure drop from Malleshwaram to Jayanagar! Seal leaking valves and supply dry tanks.",
      vehicleName: "BWSSB Water Tanker",
      bodyColor: [0.05, 0.68, 0.82],
      accentColor: [0.88, 0.98, 1.0],
      vw: 14,
      vh: 14,
      vl: 34,
      maxSpeed: 250,
      mass: 2.2,
      spawn: { x: 1120, y: 500 },
      actionVerb: "Repair Burst Main & Supply Water",
      workLabel: "Sealing Water Main Valve...",
      objectives: [
        { x: 1120, y: 320, label: "Malleshwaram Tank" },
        { x: 2720, y: 320, label: "Hebbal Reservoir" },
        { x: 4480, y: 320, label: "KR Puram Ward" },
        { x: 1120, y: 2420, label: "Jayanagar 4th Blk" },
      ],
    },
    5: {
      title: "Chapter 5: Clean Bengaluru Night Ops",
      role: "BBMP Smart Waste Marshal",
      timeOfDay: "09:30 PM • City Night Ops",
      storyHook: "Final shift! Clear KR Market to Electronic City with your zero-emission EV compactor.",
      speaker: "Commissioner Rao (BBMP Green)",
      avatar: "GREEN",
      dispatchStart: "Final night sweep! Collect overflowing market waste and bring Namma Bengaluru to 100% clean.",
      vehicleName: "BBMP EV Waste Truck",
      bodyColor: [0.14, 0.74, 0.36],
      accentColor: [0.86, 0.99, 0.90],
      vw: 13,
      vh: 12,
      vl: 30,
      maxSpeed: 265,
      mass: 1.9,
      spawn: { x: 320, y: 1920 },
      actionVerb: "Load & Compact Waste Bins",
      workLabel: "Compacting Smart Waste...",
      objectives: [
        { x: 320, y: 1720, label: "KR Market Hub" },
        { x: 320, y: 2420, label: "Banashankari" },
        { x: 1120, y: 1020, label: "Shivajinagar" },
        { x: 2720, y: 3120, label: "E-City Recycling" },
      ],
    },
  };

  function buildWorld() {
    // Static instance format: [x, y, z, sx, sy, sz, yaw, r, g, b, texId]
    const staticBlocks = [];
    const colliders = [];
    const intersections = [];
    const streetlamps = [];

    const addBox = (x, y, z, sx, sy, sz, yaw, r, g, b, texId = 14) => {
      staticBlocks.push([x, y, z, sx, sy, sz, yaw, r, g, b, texId]);
    };

    const addCollider = (minX, maxX, minZ, maxZ, label) => {
      colliders.push({ minX, maxX, minZ, maxZ, label });
    };

    // 0. Base Ground Slab
    addBox(WORLD_W / 2, -2, WORLD_H / 2, WORLD_W, 4, WORLD_H, 0, 0.22, 0.26, 0.22, 14);

    // 1. Roads (Asphalt texId=0) + Sidewalk Pavers (texId=1) + Lane Dashes + Streetlamps
    for (const rx of ROADS_X) {
      addBox(rx, 0.16, WORLD_H / 2, ROAD_W + 24, 0.32, WORLD_H, 0, 0.92, 0.92, 0.95, 1);
      addBox(rx, 0.38, WORLD_H / 2, ROAD_W, 0.38, WORLD_H, 0, 1.0, 1.0, 1.0, 0);
      for (let z = 45; z < WORLD_H; z += 75) {
        addBox(rx, 0.62, z, 2.8, 0.12, 30, 0, 0.96, 0.82, 0.16, 14);
      }
      for (let z = 160; z < WORLD_H; z += 340) {
        const lx = rx - ROAD_W / 2 - 11;
        addBox(lx, 12, z, 1.6, 24, 1.6, 0, 0.26, 0.30, 0.36, 14);
        addBox(lx + 4, 23.5, z, 8, 1.2, 2.0, 0, 0.35, 0.40, 0.48, 14);
        streetlamps.push({ x: lx + 6, y: 22.5, z });
      }
    }
    for (const ry of ROADS_Y) {
      addBox(WORLD_W / 2, 0.16, ry, WORLD_W, 0.32, ROAD_W + 24, 0, 0.92, 0.92, 0.95, 1);
      addBox(WORLD_W / 2, 0.38, ry, WORLD_W, 0.38, ROAD_W, 0, 1.0, 1.0, 1.0, 0);
      for (let x = 45; x < WORLD_W; x += 75) {
        addBox(x, 0.62, ry, 30, 0.12, 2.8, 0, 0.96, 0.82, 0.16, 14);
      }
    }

    // 2. Namma Metro Elevated Viaduct along y = 1020
    for (let x = 220; x < 4620; x += 140) {
      addBox(x, 22, 1020, 8, 44, 8, 0, 0.74, 0.78, 0.84, 12);
      addCollider(x - 4, x + 4, 1016, 1024, "Namma Metro Pillar");
    }
    addBox(2420, 46, 1020, 4480, 5, 22, 0, 0.96, 0.96, 0.98, 12);

    // 3. Intersections: Crosswalks, Traffic Signal Poles & Rajyotsava Flags
    for (const rx of ROADS_X) {
      for (const ry of ROADS_Y) {
        for (let off = -28; off <= 28; off += 14) {
          addBox(rx + off, 0.60, ry - ROAD_W / 2 - 7, 6, 0.1, 12, 0, 0.96, 0.96, 0.98, 14);
          addBox(rx + off, 0.60, ry + ROAD_W / 2 + 7, 6, 0.1, 12, 0, 0.96, 0.96, 0.98, 14);
        }
        const px = rx + ROAD_W / 2 + 13;
        const pz = ry + ROAD_W / 2 + 13;
        addBox(px, 10, pz, 2.2, 20, 2.2, 0, 0.22, 0.25, 0.30, 14);
        addBox(px, 18, pz, 4, 6, 4, 0, 0.10, 0.12, 0.15, 14);
        addCollider(px - 2, px + 2, pz - 2, pz + 2, "Traffic Signal");
        intersections.push({ x: rx, z: ry, px, pz, green: false });

        const fx = rx - ROAD_W / 2 - 14;
        const fz = ry - ROAD_W / 2 - 14;
        addBox(fx, 11, fz, 1.4, 22, 1.4, 0, 0.75, 0.78, 0.82, 14);
        addBox(fx + 5, 19, fz, 9, 5.5, 0.6, 0, 1.0, 1.0, 1.0, 11);
      }
    }

    // 4. Civic Billboards along key Bengaluru corridors (texId=22)
    for (const bb of [
      { x: 1850, z: 2330, yaw: 0 },
      { x: 2630, z: 950, yaw: 0 },
      { x: 3450, z: 950, yaw: 0 },
      { x: 1040, z: 950, yaw: 0 },
    ]) {
      addBox(bb.x, 11, bb.z, 3.2, 22, 3.2, bb.yaw, 0.30, 0.34, 0.40, 14);
      addBox(bb.x, 26, bb.z, 54, 24, 3.5, bb.yaw, 1.0, 1.0, 1.0, 22);
      addCollider(bb.x - 3, bb.x + 3, bb.z - 3, bb.z + 3, "Civic Billboard");
    }

    // 5. BMTC Bus Shelters along Chapter 2 Route
    for (const bx of [320, 2720, 3520, 4480]) {
      const sz = 1020 + ROAD_W / 2 + 16;
      addBox(bx, 1.0, sz, 48, 1.5, 14, 0, 0.68, 0.72, 0.78, 1);
      addBox(bx, 11.5, sz, 46, 1.8, 14, 0, 0.04, 0.44, 0.76, 13);
      addBox(bx - 20, 6, sz + 5, 2, 10, 2, 0, 0.78, 0.82, 0.88, 14);
      addBox(bx + 20, 6, sz + 5, 2, 10, 2, 0, 0.78, 0.82, 0.88, 14);
    }

    // 6. Cubbon Park (bx=1, by=1) with Gulmohar & Rain Trees
    addBox(1520, 0.55, 1370, 660, 1.1, 560, 0, 1.0, 1.0, 1.0, 6);
    addBox(1520, 7, 1370, 48, 14, 48, 0, 0.88, 0.30, 0.28, 3);
    addBox(1520, 17, 1370, 56, 6, 56, 0, 0.58, 0.16, 0.16, 14);
    addCollider(1494, 1546, 1344, 1396, "Cubbon Park Pavilion");
    for (let tx = 1240; tx <= 1800; tx += 110) {
      for (let tz = 1140; tz <= 1600; tz += 110) {
        if (Math.abs(tx - 1520) < 70 && Math.abs(tz - 1370) < 70) continue;
        const isGulmohar = (tx + tz) % 220 === 0;
        addBox(tx, 10, tz, 6, 20, 6, 0, 0.44, 0.27, 0.14, 14);
        addBox(tx, 24, tz, 28, 14, 28, 0, isGulmohar ? 0.95 : 0.18, isGulmohar ? 0.32 : 0.62, isGulmohar ? 0.28 : 0.26, 6);
        addCollider(tx - 4, tx + 4, tz - 4, tz + 4, isGulmohar ? "Gulmohar Tree" : "Rain Tree");
      }
    }

    // 7. Bellandur Lake (bx=3, by=2)
    addBox(3120, 0.40, 2070, 660, 0.8, 560, 0, 1.0, 1.0, 1.0, 7);
    addCollider(2790, 3450, 1790, 2350, "Bellandur Lake");

    // 8. INTEL INDIA ORR TECH CAMPUS (cx=3120, cz=1370)
    {
      const cx = 3120;
      const cz = 1370;
      // Tech-park plaza
      addBox(cx, 0.65, cz, 660, 1.3, 560, 0, 0.90, 0.92, 0.96, 1);

      // West Glass Tower with staggered setbacks + solar array + helipad
      addBox(cx - 155, 48, cz + 45, 170, 96, 190, 0, 1.0, 1.0, 1.0, 18);
      addBox(cx - 155, 114, cz + 45, 130, 36, 150, 0, 1.0, 1.0, 1.0, 18);
      addBox(cx - 155, 134, cz + 45, 116, 4, 136, 0, 1.0, 1.0, 1.0, 15);
      addBox(cx - 155, 137, cz + 85, 72, 2.5, 40, 0, 1.0, 1.0, 1.0, 19);
      addCollider(cx - 240, cx - 70, cz - 50, cz + 140, "Intel West Tower");

      // East Glass Tower with staggered setbacks + solar array + helipad
      addBox(cx + 155, 58, cz + 45, 170, 116, 190, 0, 1.0, 1.0, 1.0, 18);
      addBox(cx + 155, 134, cz + 45, 130, 36, 150, 0, 1.0, 1.0, 1.0, 18);
      addBox(cx + 155, 154, cz + 45, 116, 4, 136, 0, 1.0, 1.0, 1.0, 15);
      addBox(cx + 155, 157, cz + 85, 72, 2.5, 40, 0, 1.0, 1.0, 1.0, 19);
      addCollider(cx + 70, cx + 240, cz - 50, cz + 140, "Intel East Tower");

      // Multi-level illuminated glass skybridge connecting West & East towers
      addBox(cx, 72, cz + 45, 145, 18, 52, 0, 1.0, 1.0, 1.0, 18);
      addBox(cx, 94, cz + 45, 145, 14, 44, 0, 0.75, 0.94, 1.0, 2);

      // Front Tech-Park Plaza: Reflective Water Fountain
      addBox(cx, 2.0, cz - 120, 96, 3.0, 72, 0, 0.85, 0.88, 0.92, 1);
      addBox(cx, 3.4, cz - 120, 84, 1.2, 60, 0, 1.0, 1.0, 1.0, 7);
      addBox(cx, 8.0, cz - 120, 14, 10, 14, 0, 0.68, 0.88, 0.98, 13);
      addCollider(cx - 48, cx + 48, cz - 156, cz - 84, "Intel Plaza Fountain");

      // EV Charging Bays with green indicator posts
      for (let i = -2; i <= 2; i++) {
        const ex = cx + 190 + i * 24;
        const ez = cz - 155;
        addBox(ex, 0.9, ez, 16, 0.6, 26, 0, 0.14, 0.45, 0.26, 14);
        addBox(ex, 5.5, ez - 12, 3.2, 9, 3.2, 0, 0.14, 0.88, 0.42, 14);
      }

      // Security Boom-Barrier Cabin + Entrance Monument facing BMTC Road (y=1020)
      addBox(cx - 105, 7, 1135, 24, 14, 22, 0, 0.86, 0.90, 0.95, 2);
      addBox(cx - 82, 4.5, 1135, 26, 1.2, 1.6, 0, 0.96, 0.25, 0.22, 14);
      addCollider(cx - 117, cx - 93, 1124, 1146, "Intel Security Cabin");

      addBox(cx, 18, 1118, 148, 36, 12, 0, 1.0, 1.0, 1.0, 10);
      addCollider(cx - 74, cx + 74, 1112, 1124, "Intel Entrance Monument");

      // Landscaped plaza trees
      for (const tx of [cx - 260, cx - 260, cx + 260, cx + 260]) {
        const tz = tx < cx ? cz - 120 : cz - 90;
        addBox(tx, 9, tz, 5, 18, 5, 0, 0.44, 0.27, 0.14, 14);
        addBox(tx, 21, tz, 22, 12, 22, 0, 0.18, 0.65, 0.28, 6);
      }
    }

    // 9. CMRIT CAMPUS REPLICA (cx=4000, cz=1370)
    {
      const cx = 4000;
      const cz = 1370;

      // Campus green turf + tree-lined approach road
      addBox(cx, 0.60, cz, 820, 1.2, 570, 0, 0.95, 0.95, 0.95, 6);
      addBox(cx, 0.82, cz - 140, 86, 0.9, 250, 0, 0.88, 0.88, 0.90, 0); // Approach road
      // Central Green Quad / Courtyard with paved walkways & benches
      addBox(cx, 0.85, cz + 10, 320, 1.0, 210, 0, 0.92, 0.90, 0.86, 1);
      addBox(cx, 1.05, cz + 10, 180, 1.1, 110, 0, 1.0, 1.0, 1.0, 6);
      for (const bx of [cx - 110, cx + 110]) {
        addBox(bx, 2.5, cz + 10, 8, 3, 22, 0, 0.55, 0.34, 0.18, 14);
      }

      // Main Entrance Gate Arch (texId=16) + Side Security Pillars
      addBox(cx - 90, 18, 1114, 22, 36, 18, 0, 0.88, 0.82, 0.72, 17);
      addBox(cx + 90, 18, 1114, 22, 36, 18, 0, 0.88, 0.82, 0.72, 17);
      addBox(cx, 32, 1114, 170, 24, 14, 0, 1.0, 1.0, 1.0, 16);
      addCollider(cx - 101, cx - 79, 1105, 1123, "CMRIT Gate Pillar");
      addCollider(cx + 79, cx + 101, 1105, 1123, "CMRIT Gate Pillar");

      // Campus Bus Bay & Canteen Pavilion near front gate
      addBox(cx - 190, 8, 1160, 74, 16, 46, 0, 1.0, 1.0, 1.0, 5);
      addBox(cx - 190, 17.5, 1160, 80, 3.5, 52, 0, 0.58, 0.18, 0.16, 14);
      addCollider(cx - 227, cx - 153, 1137, 1183, "CMRIT Canteen Pavilion");

      // U-Shaped Main Academic Block (texId=17) with Portico, Stairs, Maroon Parapet & Solar Panels
      addBox(cx, 44, cz + 165, 480, 88, 110, 0, 1.0, 1.0, 1.0, 17);
      addBox(cx, 91, cz + 165, 492, 6, 120, 0, 0.56, 0.14, 0.14, 14);
      addBox(cx, 96, cz + 165, 180, 3, 52, 0, 1.0, 1.0, 1.0, 19); // Rooftop solar array
      // Central Portico & Stepped Stairs
      addBox(cx, 22, cz + 94, 90, 44, 34, 0, 0.92, 0.86, 0.76, 17);
      addBox(cx, 2.0, cz + 72, 98, 4.0, 18, 0, 0.75, 0.75, 0.78, 1);
      addCollider(cx - 240, cx + 240, cz + 110, cz + 220, "CMRIT Main Academic Block");

      // AI & ML / Innovation Wing (West Wing of U-shape)
      addBox(cx - 260, 38, cz + 20, 110, 76, 220, 0, 1.0, 1.0, 1.0, 17);
      addBox(cx - 260, 79, cz + 20, 116, 5, 226, 0, 0.56, 0.14, 0.14, 14);
      addCollider(cx - 315, cx - 205, cz - 90, cz + 130, "CMRIT AI & ML Innovation Wing");

      // Auditorium Block (East Wing of U-shape)
      addBox(cx + 260, 38, cz + 20, 110, 76, 220, 0, 1.0, 1.0, 1.0, 17);
      addBox(cx + 260, 79, cz + 20, 116, 5, 226, 0, 0.56, 0.14, 0.14, 14);
      addCollider(cx + 205, cx + 315, cz - 90, cz + 130, "CMRIT Auditorium Block");

      // Dedicated Basketball / Sports Court (texId=20) with Hoop Posts
      const courtX = cx + 220;
      const courtZ = cz - 165;
      addBox(courtX, 1.1, courtZ, 130, 1.2, 86, 0, 1.0, 1.0, 1.0, 20);
      addBox(courtX - 58, 9, courtZ, 2.2, 16, 2.2, 0, 0.88, 0.90, 0.94, 14);
      addBox(courtX - 54, 16, courtZ, 1.5, 8, 14, 0, 0.96, 0.98, 1.0, 14);
      addBox(courtX + 58, 9, courtZ, 2.2, 16, 2.2, 0, 0.88, 0.90, 0.94, 14);
      addBox(courtX + 54, 16, courtZ, 1.5, 8, 14, 0, 0.96, 0.98, 1.0, 14);

      // Flowering Gulmohar trees along CMRIT quad & approach road
      for (const tz of [1165, 1235, 1305]) {
        for (const tx of [cx - 64, cx + 64]) {
          addBox(tx, 9, tz, 4.5, 18, 4.5, 0, 0.44, 0.27, 0.14, 14);
          addBox(tx, 21, tz, 20, 12, 20, 0, 0.95, 0.32, 0.28, 6);
        }
      }
    }

    // 10. Remaining City Blocks: Textured Towers, Night-Lit Towers (21), Darshini Stalls (5) & Gulmohar Trees
    let idx = 0;
    for (let bx = 0; bx < ROADS_X.length - 1; bx++) {
      for (let by = 0; by < ROADS_Y.length - 1; by++) {
        if (bx === 1 && by === 1) continue; // Cubbon Park
        if (bx === 3 && by === 2) continue; // Bellandur Lake
        if (bx === 3 && by === 1) continue; // Intel Office
        if (bx === 4 && by === 1) continue; // CMRIT Campus

        const x0 = ROADS_X[bx] + ROAD_W / 2 + 54;
        const z0 = ROADS_Y[by] + ROAD_W / 2 + 54;
        const x1 = ROADS_X[bx + 1] - ROAD_W / 2 - 54;
        const z1 = ROADS_Y[by + 1] - ROAD_W / 2 - 54;
        const bw = (x1 - x0 - 66) / 2;
        const bz = (z1 - z0 - 66) / 2;

        for (let ix = 0; ix < 2; ix++) {
          for (let iz = 0; iz < 2; iz++) {
            const cx = x0 + ix * (bw + 66) + bw / 2;
            const cz = z0 + iz * (bz + 66) + bz / 2;
            const h = 58 + ((idx * 37) % 120);
            const texList = [2, 21, 4, 3];
            const tex = texList[idx % texList.length];

            addBox(cx, 12, cz, bw, 24, bz, 0, 1.0, 1.0, 1.0, 5);
            addBox(cx, h / 2 + 16, cz, bw * 0.90, h - 16, bz * 0.90, 0, 1.0, 1.0, 1.0, tex);
            addBox(cx, h + 10, cz, bw * 0.78, 5, bz * 0.78, 0, 0.9, 0.9, 0.9, 15);
            addBox(cx + 18, h + 16, cz - 14, 16, 8, 16, 0, 0.55, 0.58, 0.64, 14);

            addCollider(cx - bw / 2, cx + bw / 2, cz - bz / 2, cz + bz / 2, "Bengaluru Building");

            if (idx % 2 === 0) {
              const tx = cx - bw / 2 - 15;
              const tz = cz;
              addBox(tx, 9, tz, 4, 18, 4, 0, 0.44, 0.27, 0.14, 14);
              addBox(tx, 21, tz, 18, 11, 18, 0, 0.94, 0.34, 0.28, 6);
            }
            idx += 1;
          }
        }
      }
    }

    return { staticBlocks, colliders, intersections, streetlamps };
  }

  return {
    WORLD_W,
    WORLD_H,
    ROADS_X,
    ROADS_Y,
    ROAD_W,
    CHAPTER_LIGHTING,
    LANDMARKS,
    CHAPTER_DATA,
    buildWorld,
  };
})();
