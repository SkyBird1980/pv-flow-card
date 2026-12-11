class PvFlowCard extends HTMLElement {
  setConfig(c) { this._c = c || {}; }
  getCardSize() {
    // Groesse in HA-"Zeilen" (1 Zeile ~ 50px): aus Aspect-Hoehe ableiten
    const asp = parseFloat((this._c || {}).aspect);
    const h = isNaN(asp) ? 528 : 900 / asp;
    return Math.max(1, Math.round(h / 50));
  }
  static getConfigElement() { return document.createElement('pv-flow-card-editor'); }
  static getStubConfig() { return { type: 'custom:pv-flow-card' }; }
  set hass(h) {
    this._h = h;
    const cfg = this._c;
    const n = (id) => { const e = h.states[id]; const v = e ? parseFloat(e.state) : NaN; return isNaN(v) ? 0 : v; };
    const ok = (id) => { const e = h.states[id]; return !!e && e.state !== 'unavailable' && e.state !== 'unknown'; };
    // Konfigurierbarkeit: entities/labels aus der Card-Konfiguration, Fallback = Default-Entitaet
    const DEFAULT_ENTITIES = {
      sun: 'sun.sun',
      pv_dc_ost: 'sensor.wechselrichter_dc1_power',
      pv_dc_west: 'sensor.wechselrichter_dc2_power',
      wr_ac: 'sensor.wechselrichter_ac_power',
      front_ac: 'sensor.opendtu_ac_power',
      front_ch1: 'sensor.front_ch1_power',
      front_ch2: 'sensor.front_ch2_power',
      front_ch3: 'sensor.front_ch3_power',
      front_ch4: 'sensor.front_ch4_power',
      front_dc: 'sensor.opendtu_dc_power',
      battery_power: 'sensor.wechselrichter_battery_power',
      battery_soc: 'sensor.wechselrichter_battery_soc',
      battery_kwh: 'number.batterie_kapazitat_aktuell',
      grid: 'sensor.ksem_ac_meter_watts',
      grid_hz: 'sensor.ksem_ac_meter_hz',
      grid_v_a: 'sensor.ksem_ac_meter_phase_voltage_an',
      grid_v_b: 'sensor.ksem_ac_meter_phase_voltage_bn',
      grid_v_c: 'sensor.ksem_ac_meter_phase_voltage_cn',
      house: 'sensor.hausenergie_geglattet',
      autarky_day: 'sensor.wechselrichter_autarky_day',
      kostal_day: 'sensor.wechselrichter_energy_pv1_day',
      kostal_day2: 'sensor.wechselrichter_energy_pv2_day',
      front_day: 'sensor.opendtu_yield_day',
      export_day: 'sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag',
    };
    const eid = (k) => (cfg.entities && cfg.entities[k]) || DEFAULT_ENTITIES[k] || k;
    const sl = (k, d) => (cfg.labels && cfg.labels[k]) || d;
    const dcOst = n(eid('pv_dc_ost'));
    const dcWest = n(eid('pv_dc_west'));
    const kAc = n(eid('wr_ac'));
    const front = n(eid('front_ac'));
    const ch1 = n(eid('front_ch1'));
    const wrDc3 = n(eid('wr_dc3'));
    const ch2 = n(eid('front_ch2'));
    const ch3 = n(eid('front_ch3'));
    const ch4 = n(eid('front_ch4'));
    const odOnline = ok(eid('front_ac')) || ok(eid('front_ch1'));
    const battP = n(eid('battery_power'));
    const soc = Math.max(0, Math.min(100, n(eid('battery_soc'))));
    const kwh = n(eid('battery_kwh'));
    let grid = n(eid('grid')); // >0 = Bezug, <0 = Einspeisung
    if (cfg.grid_invert === true) grid = -grid;
    const hz = n(eid('grid_hz'));
    const vA = n(eid('grid_v_a'));
    const vB = n(eid('grid_v_b'));
    const vC = n(eid('grid_v_c'));
    const house = n(eid('house'));
    const autarky = n(eid('autarky_day'));
    const pvDc = dcOst + dcWest + n(eid('front_dc'));
    const f = (v) => Math.round(v).toLocaleString('de-DE');
    const charging = battP < -20;
    const discharging = battP > 20;
    const exporting = grid < -15;
    const importing = grid > 15;
    const kDay = n(eid('kostal_day')) + n(eid('kostal_day2')); // WR-Ertrag heute (kWh)
    const fDay = n(eid('front_day')); // Zweitanlagen-Ertrag heute (kWh)
    const expDay = n(eid('export_day')) / 1000; // Einspeisung heute (Wh -> kWh)
    const hoymilesSurplus = Math.max(0, front - house); // Überschuss -> Kostal WR -> BYD-Akku
    const surplusToBatt = hoymilesSurplus > 30 && charging && kAc < 0; // Kostal lädt BYD und bezieht AC (negative AC-Leistung)
    const sec = 'var(--secondary-text-color)';
    const AMBER = '#f59e0b', AC = '#fbbf24', CHG = '#34d399', DIS = '#a78bfa', IMP = '#ef4444', EXP = '#22c55e';

    const flow = (id, x1, y1, x2, y2, color, w) => {
      if (w < 15) return '';
      const dur = Math.min(4, Math.max(0.6, 700 / w)).toFixed(2);
      const d = 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2;
      return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" opacity="0.25"/>' +
        '<path class="pvc-f" style="animation-duration:' + dur + 's" d="' + d + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" marker-end="url(#ar' + id + ')"/>';
    };
    const PVC_SUN_B64 = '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';
    const box = (x, y, w, h, lines) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="var(--ha-card-background, var(--card-background-color, #ffffff))" stroke="rgba(128,128,128,0.45)" stroke-width="1.5"/>' + lines;
    const lbl = (x, y, t, size, fill, weight) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + ((size || 12) * 1.35) + '"' + (weight ? ' font-weight="' + weight + '"' : '') + ' style="fill:' + (fill || 'var(--primary-text-color)') + '">' + t + '</text>';

    let svg = '';
    // Sonne: Position nach aktuellem Sonnenstand (sun.sun), Fallback über Uhrzeit
    const se = h.states[eid('sun')] || h.states['sun.sun'];
    let sunX = 450, sunY = 52, sunAbove = null;
    if (se && typeof se.attributes.elevation === 'number') {
      sunAbove = se.attributes.elevation > 0;
      let az = se.attributes.azimuth; if (az > 300) az -= 360;
      // Bogen: links der Ost-Karte (x>=50) bis rechts der West-Karte (x<=570);
      // y max 52, damit Strahlen (r=34) die Kartenkanten (ab y~90) nicht beruehren
      sunX = Math.max(50, Math.min(570, 50 + (az - 90) * (520 / 180)));
      sunY = Math.max(24, Math.min(52, 52 - se.attributes.elevation * 0.31));
    } else {
      const now2 = new Date();
      const t = now2.getHours() + now2.getMinutes() / 60;
      const frac = (t - 7.5) / 9; // Fallback: ca. 07:30–16:30
      sunAbove = frac > 0 && frac < 1;
      sunX = Math.max(50, Math.min(570, 50 + frac * 520));
      sunY = Math.max(24, Math.min(52, 52 - Math.sin(Math.max(0, Math.min(1, frac)) * Math.PI) * 28));
    }
    const sunOn = pvDc > 30 && sunAbove !== false;
    // Himmel: nachts dunkelblau mit funkelnden Sternen, tagsueber helblau
    const isNight = sunAbove === false;
    svg += '<defs><linearGradient id="pvc-skyN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset="1" stop-color="#1c2a5e"/></linearGradient>' +
      '<linearGradient id="pvc-skyD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ec3ec"/><stop offset="1" stop-color="#c9e8fa"/></linearGradient></defs>';
    svg += '<rect x="0" y="0" width="900" height="116" rx="14" fill="url(#' + (isNight ? 'pvc-skyN' : 'pvc-skyD') + ')"/>';
    if (isNight) {
      // Sternenhimmel: fixe Positionen, langsam funkelnd mit gestaffelten Delays
      const stars = [[35, 22], [95, 58], [160, 18], [225, 66], [290, 30], [350, 70], [420, 16], [560, 24], [625, 62], [690, 18], [755, 55], [820, 28], [865, 68], [505, 60], [120, 38], [330, 48], [600, 40], [780, 42]];
      stars.forEach((s, i) => {
        svg += '<circle class="pvc-star" style="animation-delay:' + ((i * 0.47) % 3.2).toFixed(2) + 's;animation-duration:' + (2.6 + (i % 4) * 0.5).toFixed(1) + 's" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (i % 3 === 0 ? 1.8 : 1.2) + '" fill="#ffffff"/>';
      });
    }
    if (!isNight) {
      // Kleine Wolken, treiben dauerhaft von links nach rechts (rAF, _startAnim),
      // beim Wrap um die rechte Kante kommen sie wieder links vorne an.
      const cloud = (x, y, s) => '<g class="pvc-cloud" data-x0="' + x + '" data-y="' + y + '" data-s="' + s + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity="0.85">' +
        '<ellipse cx="0" cy="0" rx="26" ry="11" fill="#ffffff"/><ellipse cx="18" cy="-5" rx="16" ry="9" fill="#ffffff"/><ellipse cx="-16" cy="-3" rx="14" ry="8" fill="#ffffff"/><ellipse cx="2" cy="-9" rx="13" ry="8" fill="#ffffff"/></g>';
      svg += cloud(240, 46, 1);
      svg += cloud(520, 30, 0.8);
      svg += cloud(790, 52, 0.65);
    }
    if (sunAbove === false) {
      // Nacht: Sonne inkl. Strahlen komplett aus, Halbmond mit Gesicht oben mittig
      const mx = 450, my = 52;
      svg += '<circle cx="' + mx + '" cy="' + my + '" r="26" fill="#cbd5e1" opacity="0.10"/>';
      svg += '<path d="M' + mx + ' ' + (my - 18) + ' A18 18 0 0 0 ' + mx + ' ' + (my + 18) + ' Z" fill="#e2e8f0"/>';
      // Gesicht: geschlossene Augen + Laecheln
      svg += '<path d="M' + (mx - 16) + ' ' + (my - 4) + ' q3 3 6 0" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>';
      svg += '<path d="M' + (mx - 8) + ' ' + (my - 4) + ' q3 3 6 0" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>';
      svg += '<path d="M' + (mx - 13) + ' ' + (my + 5) + ' q5 4 10 0" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>';
      svg += '<text x="' + mx + '" y="' + (my + 36) + '" text-anchor="middle" font-size="11" style="fill:' + sec + '">Nacht</text>';
    } else {
      // Neue Sonne (Kawaii-Gesicht inkl. Strahlen) als Bild, doppelte Groesse (r~36).
      // Bei aktiver PV dreht sie langsam; Rotation laeuft per requestAnimationFrame (_startSpin),
      // damit sie NICHT bei jedem hass-Update/Re-Render von vorn beginnt.
      const sunR = 36, sunBox = sunR * 2;
      svg += '<g' + (sunOn ? ' class="pvc-spin" data-ox="' + sunX.toFixed(1) + '" data-oy="' + sunY.toFixed(1) + '"' : '') + ' opacity="' + (sunOn ? 1 : 0.4) + '">';
      svg += '<image href="data:image/png;base64,' + PVC_SUN_B64 + '" x="' + (sunX - sunR).toFixed(0) + '" y="' + (sunY - sunR).toFixed(0) + '" width="' + sunBox + '" height="' + sunBox + '"/>';
      svg += '</g>';
    }

    const mk = (id, c) => '<marker id="ar' + id + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="' + c + '"/></marker>';
    svg += '<defs>' + mk('a', AMBER) + mk('b', AC) + mk('c', CHG) + mk('d', DIS) + mk('e', IMP) + mk('f', EXP) + '</defs>';

    // Pfeile werden gesammelt und NACH den Karten gezeichnet (damit sie nicht verdeckt werden)
    let flows = '';
    const allFlows = !!(cfg.show_all_arrows);
    // Optionaler WR-Block (3. Kostal-String): nur wenn Entitaet wr_dc3 konfiguriert
    const wr3On = !!(cfg.entities && cfg.entities.wr_dc3);
    // PV -> Kostal (Ost links, West Mitte; wenn WR3-Block aktiv, schiebt sich West nach rechts)
    flows += flow('a', 160, 158, 268, 212, AMBER, dcOst);
    flows += flow('a', wr3On ? 500 : 450, 158, 342, 212, AMBER, dcWest);
    // WR3-Block (theoretischer 3. Kostal-String) -> Kostal WR: DC-Pfeil wie bei Ost/West
    if (wr3On) flows += flow('a', 334, 158, 322, 212, AMBER, wrDc3);
    // Kostal -> Haus
    flows += flow('b', 382, 242, 538, 242, AC, kAc);
    // OpenDTU -> Haus
    flows += flow('b', 715, 178, 662, 206, AC, front);
    // Netz <-> Haus: Bezug kommt von der NETZ-Seite, Einspeisung von der Haus-Seite (ueber der Klemme)
    if (importing || allFlows) flows += flow('e', 688, 344, 640, 286, IMP, importing ? grid : 20);
    // Einspeisung von beiden WRs zum Netz, aufgeteilt nach AC-Anteil
    let kEx = 0, fEx = 0;
    if (exporting || allFlows) {
      const ex = exporting ? -grid : 0;
      const tot = Math.max(1, kAc + front);
      kEx = exporting ? ex * kAc / tot : 120;
      fEx = exporting ? ex - kEx : 80;
      flows += flow('f', 382, 262, 648, 358, EXP, Math.max(kEx, 20));
      flows += flow('f', 795, 184, 756, 344, EXP, Math.max(fEx, 20));
    }
    // OpenDTU-Überschuss -> Kostal WR (lädt BYD-Akku) — führt unter der PV-West-Fläche entlang
    const spX1 = 690, spY1 = 168, spX2 = 382, spY2 = 225;
    if (surplusToBatt || allFlows) flows += flow('b', spX1, spY1, spX2, spY2, AC, surplusToBatt ? hoymilesSurplus : 60);
    // Batterie: Lädt von links, entlädt nach rechts — an der Batterieklemme
    // (seitlich am Batteriekasten, links/rechts von der Mitte, oben am Kasten)
    const bTopY = 338, bMidY = 397;
    if (charging || allFlows) flows += flow('c', 252, bTopY, 270, bTopY + 40, CHG, charging ? -battP : 35);
    if (discharging || allFlows) flows += flow('d', 338, bTopY + 40, 358, bTopY, DIS, discharging ? battP : 35);

    svg += box(90, 98, 140, 60, lbl(160, 118, sl('pv_ost_title', 'PV Ost'), 13, sec) + lbl(160, 140, f(dcOst) + ' W', 17, '', 700) + lbl(160, 153, sl('pv_ost_sub', '6,15 kWp'), 10, sec));
    // Optionaler WR-Block zwischen PV Ost und PV West: gleicher Stil wie Ost/West
    // (Titel, DC-Wert groß, kWp-Unterschrift) — kein eigener AC-Wert
    if (wr3On) {
      const wr3Sub = sl('wr3_sub', '');
      svg += box(266, 98, 136, 60, lbl(334, 118, sl('wr3_title', 'PV Süd'), 13, sec) + lbl(334, 140, f(wrDc3) + ' W', 17, '', 700) + (wr3Sub ? lbl(334, 153, wr3Sub, 10, sec) : ''));
    }
    svg += box(430, 98, 140, 60, lbl(500, 118, sl('pv_west_title', 'PV West'), 13, sec) + lbl(500, 140, f(dcWest) + ' W', 17, '', 700) + lbl(500, 153, sl('pv_west_sub', '6,15 kWp'), 10, sec));
    // Nur belegte Kanäle anzeigen (verfügbare Entität UND Wert != 0); leere Kanäle entfallen
    // Front-PV-Kanäle: 2 Zeilen, pro Zeile max. 2 Kanäle
    const chList = [['front_ch1', ch1], ['front_ch2', ch2], ['front_ch3', ch3], ['front_ch4', ch4]];
    const chActive = chList.filter((c) => ok(eid(c[0])) && c[1] !== 0);
    const chTxt = chActive.map((c) => 'CH' + c[0].replace('front_ch', '') + ' ' + f(c[1])).join(' · ');
    const chLines = [];
    if (chActive.length) {
      for (let i = 0; i < chActive.length; i += 2) {
        chLines.push(chActive.slice(i, i + 2).map((c) => 'CH' + c[0].replace('front_ch', '') + ' ' + f(c[1])).join(' · '));
      }
    } else {
      chLines.push(odOnline ? 'Keine Kanäle aktiv' : 'Kanäle offline (WR aus)');
    }
    let frontBox = lbl(777, 106, sl('front_title', 'Front PV'), 11, sec, 600) + lbl(777, 122, sl('front_sub', 'OpenDTU (Hoymiles)'), 10, sec) + lbl(777, 142, f(front) + ' W AC', 15, '', 700);
    let chY = 157;
    chLines.forEach((ln) => { frontBox += lbl(777, chY, ln, 8.5, sec); chY += 11; });
    frontBox += lbl(777, chY + 3, sl('front_wp', '3× 430 Wp'), 9, sec);
    const frontH = 88 + Math.max(0, chLines.length - 1) * 11;
    svg += box(690, 90, 175, frontH, frontBox);
    svg += box(230, 212, 152, 64, lbl(306, 231, sl('wr_title', 'Kostal WR'), 13, sec) + lbl(306, 252, f(kAc) + ' W AC', 16, '', 700) + lbl(306, 268, 'DC ' + f(dcOst + dcWest) + ' W', 10, sec));
    svg += box(540, 206, 160, 80, lbl(620, 226, sl('house_title', '🏠 Haus'), 13, sec) + lbl(620, 250, f(house) + ' W', 17, '', 700) + lbl(620, 268, sl('house_sub', 'Verbrauch (geglättet)'), 10, sec));

    const bh = 94 * soc / 100;
    const by = 348 + (94 - bh);
    const bcol = charging ? CHG : discharging ? DIS : '#64748b';
    svg += '<rect x="292" y="336" width="26" height="8" rx="2" fill="rgba(128,128,128,0.6)"/>';
    svg += '<rect x="270" y="344" width="70" height="106" rx="10" fill="var(--ha-card-background, var(--card-background-color, #ffffff))" stroke="rgba(128,128,128,0.5)" stroke-width="2"/>';
    svg += '<rect class="' + ((charging || discharging) ? 'pvc-pulse' : '') + '" x="276" y="' + by.toFixed(1) + '" width="58" height="' + Math.max(0, bh).toFixed(1) + '" rx="6" fill="' + bcol + '" opacity="0.85"/>';
    // Batterie-Text mit dunkler Kontur (paint-order:stroke), damit es auch auf pulsierender Fuellung lesbar bleibt
    const lblO = (x, y, t, size, fill, weight) => '<text class="pvc-out" x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + ((size || 12) * 1.35) + '"' + (weight ? ' font-weight="' + weight + '"' : '') + ' style="fill:' + (fill || 'var(--primary-text-color)') + '">' + t + '</text>';
    svg += lblO(305, 400, Math.round(soc) + ' %', 19, '', 700);
    svg += lblO(305, 418, (charging ? '+' : discharging ? '−' : '') + f(Math.abs(battP)) + ' W', 12, '', 600);
    svg += lblO(305, 434, charging ? 'Lädt' : discharging ? 'Entlädt' : 'Hält', 10, charging ? CHG : discharging ? DIS : '#ffffff', 600);
    svg += lblO(305, 468, sl('battery_label', 'HVS') + ' · ' + kwh.toFixed(1).replace('.', ',') + ' kWh / ' + sl('battery_capacity', '7,7 kWh'), 11, '', 600);

    const gdir = importing ? ['Bezug', IMP] : exporting ? ['Einspeisung', EXP] : ['—', sec];
    svg += box(650, 344, 190, 106, lbl(745, 364, sl('grid_title', 'Netz (KSEM)'), 12, sec) + lbl(745, 386, f(Math.abs(grid)) + ' W', 16, '', 700) + lbl(745, 402, gdir[0], 11, gdir[1], 600) + lbl(745, 428, 'L1 ' + Math.round(vA) + ' · L2 ' + Math.round(vB) + ' · L3 ' + Math.round(vC) + ' V · ' + hz.toFixed(2).replace('.', ',') + ' Hz', 8, sec));
    // Alle Pfeile (auch bedingte)obersten Layer — NACH allen Karten gezeichnet
    svg += flows;
    // Label-Positionen an die neuen Pfeil-Endpunkte anpassen
    if (exporting && kEx > 5) {
      let ang = Math.atan2(358 - 262, 648 - 382) * 180 / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      svg += '<text x="' + ((382 + 648) / 2).toFixed(0) + '" y="' + ((262 + 358) / 2 - 10).toFixed(0) + '" text-anchor="middle" font-size="13.5" font-weight="600" transform="rotate(' + ang.toFixed(1) + ' ' + ((382 + 648) / 2).toFixed(0) + ' ' + ((262 + 358) / 2 - 10).toFixed(0) + ')" style="fill:' + EXP + '">Einspeisung</text>';
    }
    if (exporting && fEx > 5) {
      const ang = Math.atan2(344 - 184, 756 - 795) * 180 / Math.PI;
      svg += '<text x="' + ((795 + 756) / 2 + 14).toFixed(0) + '" y="' + ((184 + 344) / 2).toFixed(0) + '" text-anchor="middle" font-size="13.5" font-weight="600" transform="rotate(' + ang.toFixed(1) + ' ' + ((795 + 756) / 2 + 14).toFixed(0) + ' ' + ((184 + 344) / 2).toFixed(0) + ')" style="fill:' + EXP + '">Einspeisung</text>';
    }
    if (surplusToBatt || allFlows) {
      let ang = Math.atan2(spY2 - spY1, spX2 - spX1) * 180 / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      const mx = (spX1 + spX2) / 2, my = (spY1 + spY2) / 2 - 10;
      svg += '<text x="' + mx.toFixed(0) + '" y="' + my.toFixed(0) + '" text-anchor="middle" font-size="13.5" font-weight="600" transform="rotate(' + ang.toFixed(1) + ' ' + mx.toFixed(0) + ' ' + my.toFixed(0) + ')" style="fill:' + AC + '">Laden ← Überschuss</text>';
    }

    const kwhFmt = (v) => v.toFixed(1).replace('.', ',') + ' kWh';
    if (cfg.footer !== false) {
      svg += lbl(450, 498, sl('footer_autarky', 'Autarkie heute ') + Math.round(autarky) + ' %   ·   ' + sl('footer_pv', 'PV gesamt ') + f(pvDc) + ' W   ·   ' + sl('footer_export', 'Einspeisung heute ') + kwhFmt(expDay), 12, sec);
      svg += lbl(450, 516, sl('footer_wr', 'Kostal heute ') + kwhFmt(kDay) + '   ·   ' + sl('footer_front', 'OpenDTU heute ') + kwhFmt(fDay) + '   ·   ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), 12, sec);
    }

    this.style.display = 'block';
    this.style.width = '100%';
    this.style.boxSizing = 'border-box';
    // Breite/Hoehe: Default = 75% der Spaltenbreite, seitenfuellend ( Hoehe aus viewBox).
    // Overrides: max_width (px), width (z.B. "100%"), aspect (Seitenverhaeltnis).
    const c = this._c || {};
    const maxW = parseFloat(c.max_width);
    const asp = parseFloat(c.aspect);
    const width = c.width;
    let cardStyle = 'display:block;box-sizing:border-box;margin-left:auto;margin-right:auto';
    if (width) {
      cardStyle += ';width:' + width;
    } else {
      cardStyle += ';width:75%';
    }
    if (!isNaN(maxW) && maxW > 0) cardStyle += ';max-width:' + maxW + 'px';
    if (!isNaN(asp) && asp > 0) cardStyle += ';aspect-ratio:' + asp;
    const html = '<ha-card style="' + cardStyle + '">' +
      '<style>.pvc-out{paint-order:stroke;stroke:#000000;stroke-width:3px;stroke-linejoin:round}.pvc-f{stroke-dasharray:9 13;animation-name:pvc-dash;animation-timing-function:linear;animation-iteration-count:infinite}.pvc-pulse{animation:pvc-pls 1.6s ease-in-out infinite}.pvc-star{animation:pvc-tw 3s ease-in-out infinite}@keyframes pvc-tw{0%,100%{opacity:0.15}50%{opacity:0.95}}@keyframes pvc-dash{to{stroke-dashoffset:-22}}@keyframes pvc-pls{0%,100%{opacity:0.9}50%{opacity:0.4}}</style>' +
      '<svg viewBox="0 0 900 528" style="width:100%;height:auto;display:block">' + svg + '</svg></ha-card>';
    if (html === this._last) return;
    this._last = html;
    this.innerHTML = html;
    this._startAnim();
  }

  // Animationen per rAF: Winkel (Sonne) und Wolkenposition zaehlen ueber Re-Renders
  // hinweg weiter (this._rot / this._cloudT); die Wolken laufen von links nach rechts
  // und wrappen an der rechten Kante wieder nach links. Kein CSS-Neustart bei hass-Updates.
  _startAnim() {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    const spin = this.querySelector('svg .pvc-spin');
    const clouds = Array.from(this.querySelectorAll('svg .pvc-cloud'));
    if (!spin && clouds.length === 0) return;
    let last = null;
    const step = (t) => {
      if (!spin.isConnected && clouds.every((el) => !el.isConnected)) { this._raf = null; return; }
      if (last === null) last = t;
      const dt = Math.min(0.25, (t - last) / 1000); // Tab-Wechsel abfedern
      last = t;
      this._cloudT = (this._cloudT || 0) + dt;
      if (spin.isConnected) {
        this._rot = ((this._rot || 0) + dt * 360 / 26) % 360;
        spin.setAttribute('transform', 'rotate(' + this._rot.toFixed(2) + ' ' + spin.getAttribute('data-ox') + ' ' + spin.getAttribute('data-oy') + ')');
      }
      for (const el of clouds) {
        if (!el.isConnected) continue;
        const s = parseFloat(el.getAttribute('data-s')) || 1;
        const y = el.getAttribute('data-y');
        const w = 70 * s;                       // Wolken-Breite (skalierter Ausschnitt)
        const x0 = parseFloat(el.getAttribute('data-x0')) || 0;
        const speed = 6 + 8 * s;                // groessere Wolken ziehen etwas schneller
        const range = 900 + 2 * w;
        let x = ((x0 + w + this._cloudT * speed) % range + range) % range - w;
        el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y + ') scale(' + s + ')');
      }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }
}

class PvFlowCardEditor extends HTMLElement {
  _ecVal(cfg, path, dflt) {
    let o = cfg;
    for (const p of path) { if (!o || typeof o !== 'object') return dflt; o = o[p]; }
    return (o === undefined || o === null || o === '') ? dflt : o;
  }
  _ecSet(cfg, path, val) {
    let o = cfg;
    for (let i = 0; i < path.length - 1; i++) {
      if (!o[path[i]] || typeof o[path[i]] !== 'object') o[path[i]] = {};
      o = o[path[i]];
    }
    o[path[path.length - 1]] = val;
  }
  _ecDel(cfg, path) {
    let o = cfg;
    for (let i = 0; i < path.length - 1; i++) { if (!o[path[i]]) return; o = o[path[i]]; }
    delete o[path[path.length - 1]];
  }
  _ent(key, label, dflt, hint) { return { key, label, dflt, hint: hint || '' }; }
  _lbl(key, label, dflt) { return { key, label, dflt }; }
  // Entitäten/Labels sind nach Wechselrichter/Anlage gruppiert (Kategorie-Keys
  // matching die render-Kategorien). Neue Keys hier eintragen (PROMPT-Regel 6).
  _defs() {
    return {
      entities: [
        { cat: 'Kostal WR', items: [
          this._ent('pv_dc_ost', 'PV Ost (DC)', 'sensor.wechselrichter_dc1_power'),
          this._ent('pv_dc_west', 'PV West (DC)', 'sensor.wechselrichter_dc2_power'),
          this._ent('wr_dc3', 'PV Süd (DC, optional)', '', 'sensor.mein_dritter_string'),
          this._ent('wr_ac', 'WR AC', 'sensor.wechselrichter_ac_power'),
          this._ent('battery_power', 'Batterie Leistung', 'sensor.wechselrichter_battery_power'),
          this._ent('battery_soc', 'Batterie SoC', 'sensor.wechselrichter_battery_soc'),
          this._ent('battery_kwh', 'Batterie Kapazität', 'number.batterie_kapazitat_aktuell'),
          this._ent('autarky_day', 'Autarkie heute', 'sensor.wechselrichter_autarky_day'),
          this._ent('kostal_day', 'WR Ertrag Tag 1', 'sensor.wechselrichter_energy_pv1_day'),
          this._ent('kostal_day2', 'WR Ertrag Tag 2', 'sensor.wechselrichter_energy_pv2_day'),
        ] },
        { cat: 'Front PV (OpenDTU)', items: [
          this._ent('front_ac', 'Front AC', 'sensor.opendtu_ac_power'),
          this._ent('front_ch1', 'Front CH1', 'sensor.front_ch1_power'),
          this._ent('front_ch2', 'Front CH2', 'sensor.front_ch2_power'),
          this._ent('front_ch3', 'Front CH3', 'sensor.front_ch3_power'),
          this._ent('front_ch4', 'Front CH4', 'sensor.front_ch4_power'),
          this._ent('front_dc', 'Front DC', 'sensor.opendtu_dc_power'),
          this._ent('front_day', 'Front Ertrag Tag', 'sensor.opendtu_yield_day'),
        ] },
        { cat: 'Netz', items: [
          this._ent('grid', 'Netz', 'sensor.ksem_ac_meter_watts'),
          this._ent('grid_hz', 'Netz Hz', 'sensor.ksem_ac_meter_hz'),
          this._ent('grid_v_a', 'Netz L1', 'sensor.ksem_ac_meter_phase_voltage_an'),
          this._ent('grid_v_b', 'Netz L2', 'sensor.ksem_ac_meter_phase_voltage_bn'),
          this._ent('grid_v_c', 'Netz L3', 'sensor.ksem_ac_meter_phase_voltage_cn'),
          this._ent('export_day', 'Einspeisung Tag', 'sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag'),
        ] },
        { cat: 'Haus & Sonne', items: [
          this._ent('house', 'Haus', 'sensor.hausenergie_geglattet'),
          this._ent('sun', 'Sonne', 'sun.sun'),
        ] },
      ],
      labels: [
        { cat: 'Kostal WR', items: [
          this._lbl('wr_title', 'WR Titel', 'Kostal WR'),
          this._lbl('pv_ost_title', 'PV Ost Titel', 'PV Ost'),
          this._lbl('pv_ost_sub', 'PV Ost Sub', '6,15 kWp'),
          this._lbl('pv_west_title', 'PV West Titel', 'PV West'),
          this._lbl('pv_west_sub', 'PV West Sub', '6,15 kWp'),
          this._lbl('wr3_title', 'PV Süd Titel', 'PV Süd'),
          this._lbl('wr3_sub', 'PV Süd Sub (kWp)', '', '4,60 kWp'),
          this._lbl('battery_label', 'Batterie Label', 'HVS'),
          this._lbl('battery_capacity', 'Batterie Kapazität', '7,7 kWh'),
        ] },
        { cat: 'Front PV (OpenDTU)', items: [
          this._lbl('front_title', 'Front Titel', 'Front PV'),
          this._lbl('front_sub', 'Front Sub', 'OpenDTU (Hoymiles)'),
          this._lbl('front_wp', 'Front Wp', '3× 430 Wp'),
        ] },
        { cat: 'Netz', items: [
          this._lbl('grid_title', 'Netz Titel', 'Netz (KSEM)'),
        ] },
        { cat: 'Haus & Sonne', items: [
          this._lbl('house_title', 'Haus Titel', '🏠 Haus'),
          this._lbl('house_sub', 'Haus Sub', 'Verbrauch (geglättet)'),
        ] },
        { cat: 'Fußzeile', items: [
          this._lbl('footer_autarky', 'Fußzeile Autarkie', 'Autarkie heute '),
          this._lbl('footer_pv', 'Fußzeile PV', 'PV gesamt '),
          this._lbl('footer_export', 'Fußzeile Einspeisung', 'Einspeisung heute '),
          this._lbl('footer_wr', 'Fußzeile WR', 'Kostal heute '),
          this._lbl('footer_front', 'Fußzeile Front', 'OpenDTU heute '),
        ] },
      ],
    };
  }

  setConfig(config) {
    this._config = config || {};
    this._render();
  }

  _fire() {
    if (!this._config) return;
    const evt = new CustomEvent('config-changed', {
      detail: { config: this._config },
      bubbles: true,
      composed: true,
    });
    this.dispatchEvent(evt);
  }

  _render() {
    const cfg = this._config || {};
    const defs = this._defs();
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const row = (kind, d, val) => {
      const path = [kind, d.key];
      const ph = d.dflt || d.hint || '';
      return '<div style="display:flex;align-items:center;gap:8px;margin:4px 0">' +
        '<label style="flex:0 0 150px;font-size:13px;color:var(--secondary-text-color)">' + esc(d.label) + '</label>' +
        '<input type="text" data-kind="' + kind + '" data-key="' + d.key + '" data-dflt="' + esc(d.dflt) + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '" style="flex:1;padding:6px 8px;border:1px solid var(--divider-color);border-radius:6px;background:var(--card-background-color);color:var(--primary-text-color)">' +
        '</div>';
    };
    const section = (title, inner) => '<div style="margin:10px 0"><div style="font-weight:600;font-size:14px;margin:6px 0;border-bottom:1px solid var(--divider-color);padding-bottom:4px">' + title + '</div>' + inner + '</div>';

    let html = '<div style="padding:12px">';
    // Optionen
    html += section('Optionen',
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="grid_invert"' + (cfg.grid_invert === true ? ' checked' : '') + '> Netz-Vorzeichen umdrehen (grid_invert)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="show_all_arrows"' + (cfg.show_all_arrows === true ? ' checked' : '') + '> Alle Pfeile dauerhaft einblenden (Debug)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="footer"' + (cfg.footer !== false ? ' checked' : '') + '> Fußzeile anzeigen</label>'
    );
    // Entities/Labels: nach Wechselrichter-Kategorie gruppiert
    let entHtml = '';
    for (const g of defs.entities) {
      let inner = '';
      for (const d of g.items) inner += row('entities', d, this._ecVal(cfg, ['entities', d.key], d.dflt));
      entHtml += section(g.cat, inner);
    }
    html += section('Entitäten', entHtml);
    let lblHtml = '';
    for (const g of defs.labels) {
      let inner = '';
      for (const d of g.items) inner += row('labels', d, this._ecVal(cfg, ['labels', d.key], d.dflt));
      lblHtml += section(g.cat, inner);
    }
    html += section('Beschriftungen', lblHtml);
    html += '</div>';
    this.innerHTML = html;

    // Event-Delegation: aendert -> Config updaten (Entitäten/Labels nur wenn != Default)
    this.oninput = (e) => {
      const t = e.target;
      if (t.tagName !== 'INPUT') return;
      if (t.type === 'checkbox') {
        const opt = t.getAttribute('data-opt');
        if (opt === 'grid_invert') { if (t.checked) this._ecSet(this._config, ['grid_invert'], true); else this._ecDel(this._config, ['grid_invert']); }
        if (opt === 'show_all_arrows') { if (t.checked) this._ecSet(this._config, ['show_all_arrows'], true); else this._ecDel(this._config, ['show_all_arrows']); }
        if (opt === 'footer') { if (t.checked) this._ecDel(this._config, ['footer']); else this._ecSet(this._config, ['footer'], false); }
        this._fire();
        return;
      }
      const kind = t.getAttribute('data-kind');
      const key = t.getAttribute('data-key');
      const dflt = t.getAttribute('data-dflt');
      const v = t.value;
      if (!kind || !key) return;
      if (v === dflt || v === '') this._ecDel(this._config, [kind, key]);
      else this._ecSet(this._config, [kind, key], v);
      this._fire();
    };
  }
}
if (!customElements.get('pv-flow-card')) customElements.define('pv-flow-card', PvFlowCard);
if (!customElements.get('pv-flow-card-editor')) customElements.define('pv-flow-card-editor', PvFlowCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'pv-flow-card', name: 'PV Flow Card', description: 'Animierter PV-Energiefluss mit Speicher' });
