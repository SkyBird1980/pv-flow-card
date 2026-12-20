// Versionsstand der Card — hilft beim Debugging (Browser-Konsole: pvFlowCardVersion)
const PVC_VERSION = '20261220a';
window.pvFlowCardVersion = PVC_VERSION;

// Mehrsprachigkeit: cfg.language = 'de' (Standard) oder 'en'. Beeinflusst alle
// Anzeigetexte der Card (Boxen, Pfeile, Batterie-, Netz- und Fusszeilen-Texte)
// sowie Zahlen-/Zeitformatierung. Labels, die der Nutzer explizit setzt
// (config `labels:`), haben immer Vorrang vor dem Sprach-Default.
const PVC_I18N = {
  de: {
    night: 'Nacht',
    noChannels: 'Keine Kanäle aktiv',
    channelsOffline: 'Kanäle offline (WR aus)',
    charging: 'Lädt',
    discharging: 'Entlädt',
    idle: 'Hält',
    gridImport: 'Bezug',
    gridExport: 'Einspeisung',
    chargeSurplus: 'Laden ← Überschuss',
    houseTitle: 'Haus',
    houseSub: 'Verbrauch (geglättet)',
    wrTitle: 'Haupt WR',
    bkwTitle: 'Balkonkraftwerk',
    gridTitle: 'Netz (KSEM)',
    batteryLabel: 'Speicher',
    pv1Sub: '6,15 kWp',
    pv2Sub: '6,15 kWp',
    footerAutarky: 'Autarkie heute ',
    footerPv: 'PV gesamt ',
    footerExport: 'Einspeisung heute ',
    footerWr: 'Haupt-WR heute ',
    footerBkw: 'Balkonkraftwerk heute ',
  },
  en: {
    night: 'Night',
    noChannels: 'No channels active',
    channelsOffline: 'Channels offline (inverter off)',
    charging: 'Charging',
    discharging: 'Discharging',
    idle: 'Idle',
    gridImport: 'Import',
    gridExport: 'Export',
    chargeSurplus: 'Charge ← Surplus',
    houseTitle: 'House',
    houseSub: 'Consumption (smoothed)',
    wrTitle: 'Main WR',
    bkwTitle: 'Balcony PV',
    gridTitle: 'Grid (KSEM)',
    batteryLabel: 'Battery',
    pv1Sub: '6.15 kWp',
    pv2Sub: '6.15 kWp',
    footerAutarky: 'Self-sufficiency today ',
    footerPv: 'PV total ',
    footerExport: 'Export today ',
    footerWr: 'Main WR today ',
    footerBkw: 'Balcony PV today ',
  },
};

// ---- Sonnen-Physik + Abbildung (Sonnenlauf-Bogen; Formeln wie das
// ---- Screensaver-Chart, chart.py: Deklination + Stundenwinkel) ----
const PVC_DEG = Math.PI / 180;
// Sonnen-Deklination in Grad (grobe Formel, +-0.3 Grad)
const pvcDeclination = (dayOfYear) => 23.44 * Math.sin(PVC_DEG * 360.0 * (284 + dayOfYear) / 365.0);
// Echter Sonnenstand (elev, azim) fuer lokale Dezimalstunden; Azimut:
// 0=Nord, 90=Ost, 180=Sued, 270=West (HA-Konvention). Die Laengengrad-
// Korrektur der wahren Ortszeit fehlt absichtlich (Bahn passt zur Uhrzeit).
const pvcElevAzim = (lat, lon, dayOfYear, hour) => {
  const d = pvcDeclination(dayOfYear) * PVC_DEG;
  const la = lat * PVC_DEG;
  const ha = 15.0 * (hour - 12.0) * PVC_DEG;
  let sinE = Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(ha);
  sinE = Math.max(-1, Math.min(1, sinE));
  const elev = Math.asin(sinE) / PVC_DEG;
  const azS = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(d) * Math.cos(la));
  return [elev, (180.0 + azS / PVC_DEG) % 360.0];
};
// Heutige Sonnenbahn: Punkte [elev, azim] mit elev > 0, 5-Minuten-Schritte
const pvcSunPath = (lat, lon, dayOfYear) => {
  const pts = [];
  for (let m = 0; m < 24 * 60; m += 5) {
    const p = pvcElevAzim(lat, lon, dayOfYear, m / 60.0);
    if (p[0] > 0) pts.push(p);
  }
  return pts;
};
// Sonnen-Abbildung (viewBox 900x528, Himmel y 0..116) — NICHT hart umbauen:
// Sonne UND Sonnenlauf-Bogen rechnen hiermit, damit die Sonne exakt auf der
// Bahn liegt. x: Azimut 90 (Ost) -> 40 bis 270 (West) -> 860 (Strahlen r=36
// bleiben im Himmel); KEIN >300-Folding (sonst klemmt der Sommer-Sonnenunter-
// gang links fest). y: Elev 0..90 -> 52..24 mit sqrt-Skala, damit die tiefe
// Wintersonne noch sichtbar auf- und absteigt.
const pvcSunXY = (elev, azim) => {
  const fx = Math.max(0, Math.min(1, (azim - 90) / 180));
  const fy = Math.max(0, Math.min(1, elev / 90));
  return [40 + fx * 820, 52 - Math.sqrt(fy) * 28];
};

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
    if (!h || !h.states) { this._h = h; return; } // Guard: HA kann hass=null liefern
    this._h = h;
    const cfg = this._c;
    // Sprache (cfg.language: 'de' = Standard, 'en'): Texte + Zahlenformat
    const langEn = cfg.language === 'en';
    const T = langEn ? PVC_I18N.en : PVC_I18N.de;
    const dec = (v, d) => v.toFixed(d).replace('.', langEn ? '.' : ',');
    const n = (id) => { const e = h.states[id]; const v = e ? parseFloat(e.state) : NaN; return isNaN(v) ? 0 : v; };
    const ok = (id) => { const e = h.states[id]; return !!e && e.state !== 'unavailable' && e.state !== 'unknown'; };
    // Konfigurierbarkeit: entities/labels aus der Card-Konfiguration, Fallback = Default-Entitaet
    const DEFAULT_ENTITIES = {
      sun: 'sun.sun',
      wr_ac: 'sensor.wechselrichter_ac_power',
      bkw_ac: 'sensor.opendtu_ac_power',
      bkw_ch1: 'sensor.bkw_ch1_power',
      bkw_ch2: 'sensor.bkw_ch2_power',
      bkw_ch3: 'sensor.bkw_ch3_power',
      bkw_ch4: 'sensor.bkw_ch4_power',
      bkw_dc: 'sensor.opendtu_dc_power',
      battery_power: 'sensor.wechselrichter_battery_power',
      battery_soc: 'sensor.wechselrichter_battery_soc',
      grid: 'sensor.ksem_ac_meter_watts',
      grid_hz: 'sensor.ksem_ac_meter_hz',
      grid_v_a: 'sensor.ksem_ac_meter_phase_voltage_an',
      grid_v_b: 'sensor.ksem_ac_meter_phase_voltage_bn',
      grid_v_c: 'sensor.ksem_ac_meter_phase_voltage_cn',
      house: 'sensor.hausenergie_geglattet',
      autarky_day: 'sensor.wechselrichter_autarky_day',
      wr_day: 'sensor.wechselrichter_energy_pv1_day',
      wr_day2: 'sensor.wechselrichter_energy_pv2_day',
      bkw_day: 'sensor.opendtu_yield_day',
      export_day: 'sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag',
    };
    const eid = (k) => (cfg.entities && cfg.entities[k]) || DEFAULT_ENTITIES[k] || k;
    // Labels werden als SVG-Text eingesetzt; Sonderzeichen escapen, damit
    // Konfigurationstexte mit <, > oder & das Rendering nicht brechen.
    const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const sl = (k, d) => esc((cfg.labels && cfg.labels[k]) || d);
    // Klickbare Werte: Klick auf einen Wert oeffnet den HA-Verlaufsdialog fuer die
    // dazugehoerige Entitaet (more-info-Detail-Popup, gleiches Verhalten wie HA-eigene
    // Karten). mi(key) liefert die Entitaet-ID oder '' (nicht vorhanden/unavailable);
    // lbl/lblO haengen daraus das data-ent-Attribut + die Klick-Klasse. Der
    // Klick-Handler unten feuert das more-info-Event.
    const mi = (key) => { const id = eid(key); const e = h.states[id]; return (!e || e.state === 'unavailable' || e.state === 'unknown') ? '' : id; };
    const miAttr = (ent) => ent ? ' class="pvc-cl" data-ent="' + esc(ent) + '"' : '';
    // Klick-Handler registriert sich einmalig pro Card-Instanz; er feuert das
    // HA-eigene more-info-Event -> Standard-Verlaufsdialog (histogram) fuer die
    // jeweilige Entitaet.
    if (!this._miBound) {
      this._miBound = true;
      this.addEventListener('click', (ev) => {
        let t = ev.target;
        if (!t || !t.classList) return;
        // Klick kann auf <text> oder auf einem untergeordneten <tspan> landen
        let el = t.classList.contains('pvc-cl') ? t : t.closest && t.closest('.pvc-cl');
        if (!el) return;
        const ent = el.getAttribute('data-ent');
        if (!ent) return;
        ev.stopPropagation();
        this.dispatchEvent(new CustomEvent('hass-more-info', {
          bubbles: true, composed: true,
          detail: { entityId: ent },
        }));
      });
    }
    const dcOst = n(eid('pv_dc1'));
    const dcWest = n(eid('pv_dc2'));
    const kAc = n(eid('wr_ac'));
    const bkw = n(eid('bkw_ac'));
    const ch1 = n(eid('bkw_ch1'));
    const wrDc3 = n(eid('wr_dc3'));
    const wrDc4 = n(eid('wr_dc4'));
    const ch2 = n(eid('bkw_ch2'));
    const ch3 = n(eid('bkw_ch3'));
    const ch4 = n(eid('bkw_ch4'));
    const odOnline = ok(eid('bkw_ac')) || ok(eid('bkw_ch1'));
    const battP = n(eid('battery_power'));
    const soc = Math.max(0, Math.min(100, n(eid('battery_soc'))));
    // Restkapazität: explizit konfigurierte battery_kwh-Entität hat Vorrang
    // (Abwärtskompatibilität); sonst Berechnung SoC × Gesamtkapazität
    // (cfg.battery_capacity_kwh) — dann ist keine eigene Entität nötig.
    const capKwh = parseFloat(cfg.battery_capacity_kwh);
    const kwhEnt = (cfg.entities || {}).battery_kwh;
    const kwh = kwhEnt ? n(kwhEnt) : (capKwh > 0 ? soc / 100 * capKwh : 0);
    let grid = n(eid('grid')); // >0 = Bezug, <0 = Einspeisung
    if (cfg.grid_invert === true) grid = -grid;
    const hz = n(eid('grid_hz'));
    const vA = n(eid('grid_v_a'));
    const vB = n(eid('grid_v_b'));
    const vC = n(eid('grid_v_c'));
    const house = n(eid('house'));
    const autarky = n(eid('autarky_day'));
    const pvDc = dcOst + dcWest + n(eid('bkw_dc'));
    const f = (v) => Math.round(v).toLocaleString(langEn ? 'en-US' : 'de-DE');
    const charging = battP < -20;
    const discharging = battP > 20;
    const exporting = grid < -15;
    const importing = grid > 15;
    const kDay = n(eid('wr_day')) + n(eid('wr_day2')) + n(eid('wr_dc3_day')) + n(eid('wr_dc4_day')); // WR-Ertrag heute inkl. optionaler Strings 3+4 (kWh)
    const fDay = n(eid('bkw_day')); // Zweitanlagen-Ertrag heute (kWh)
    const expDay = n(eid('export_day')) / 1000; // Einspeisung heute (Wh -> kWh)
    const hoymilesSurplus = Math.max(0, bkw - house); // Überschuss -> WR -> BYD-Akku
    const surplusToBatt = hoymilesSurplus > 30 && charging && kAc < 0; // WR lädt BYD und bezieht AC (negative AC-Leistung)
    const sec = 'var(--secondary-text-color)';
    const AMBER = '#f59e0b', AC = '#fbbf24', CHG = '#34d399', DIS = '#a78bfa', IMP = '#ef4444', EXP = '#22c55e';

    const flow = (id, x1, y1, x2, y2, color, w) => {
      if (w < 15) return '';
      const dur = Math.min(4, Math.max(0.6, 700 / w)).toFixed(2);
      const d = 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2;
      // Startversatz NUR aus der statischen Pfeil-Geometrie (PROMPT.md Regel 3):
      // haengte er am Leistungswert w (frueher + w*3), spring die Phase bei
      // JEDER Wert_aenderung. Der Dash-Offset wird zusaetzlich pro Pfeil
      // INTEGIERT (see _startAnim), damit auch die geschwindigkeitsabhaengige
      // Dauer (data-dur folgt w) die Position nicht springen laesst.
      const ph = ((x1 * 7 + y1 * 13 + x2 * 17 + y2 * 23) % 22 + 22) % 22;
      const key = x1 + '_' + y1 + '_' + x2 + '_' + y2;
      return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" opacity="0.25"/>' +
        '<path class="pvc-f" data-k="' + key + '" data-dur="' + dur + '" data-ph="' + ph.toFixed(2) + '" d="' + d + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" marker-end="url(#ar' + id + ')"/>';
    };
    const PVC_SUN_BODY_B64 = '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';
    const PVC_RAYS_B64 = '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';
    const box = (x, y, w, h, lines) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="var(--ha-card-background, var(--card-background-color, #ffffff))" stroke="rgba(128,128,128,0.45)" stroke-width="1.5"/>' + lines;
    const lbl = (x, y, t, size, fill, weight, ent) => '<text' + miAttr(ent) + ' x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + ((size || 12) * 1.35) + '"' + (weight ? ' font-weight="' + weight + '"' : '') + ' style="fill:' + (fill || 'var(--primary-text-color)') + '">' + t + '</text>';

    let svg = '';
    // Sonne: Position nach aktuellem Sonnenstand (sun.sun). Fallback-Stufen:
    // (1) Sonnen-Physik aus zone.home + Uhrzeit (gleiche Formeln wie der
    //     Sonnenlauf-Bogen), (2) reine Uhrzeit-Naeherung. Der Sonnenlauf-Bogen
    //     (show_sun_path) nutzt dieselbe Abbildung (pvcSunXY) — die Sonne liegt
    //     damit auf der gezeichneten Bahn.
    const se = h.states[eid('sun')] || h.states['sun.sun'];
    const zone = h.states['zone.home'];
    const zoneLat = zone && typeof zone.attributes.latitude === 'number' ? zone.attributes.latitude : null;
    const zoneLon = zone && typeof zone.attributes.longitude === 'number' ? zone.attributes.longitude : null;
    const now2 = new Date();
    const dayOfYear = Math.ceil((now2 - new Date(now2.getFullYear(), 0, 0)) / 86400000);
    let sunX = 450, sunY = 52, sunAbove = null;
    if (se && typeof se.attributes.elevation === 'number') {
      sunAbove = se.attributes.elevation > 0;
      [sunX, sunY] = pvcSunXY(se.attributes.elevation, se.attributes.azimuth);
    } else if (zoneLat !== null && zoneLon !== null) {
      const t = now2.getHours() + now2.getMinutes() / 60;
      const [el2, az2] = pvcElevAzim(zoneLat, zoneLon, dayOfYear, t);
      sunAbove = el2 > 0;
      [sunX, sunY] = pvcSunXY(el2, az2);
    } else {
      const t = now2.getHours() + now2.getMinutes() / 60;
      const frac = (t - 7.5) / 9; // Fallback: ca. 07:30–16:30
      sunAbove = frac > 0 && frac < 1;
      sunX = Math.max(40, Math.min(860, 40 + frac * 820));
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
        // Funkeln per rAF (_startAnim), nicht per CSS-Keyframe: bei jedem Re-Render
        // wuerde die CSS-Animation von vorn starten (sichtbarer Reset). Phase ist
        // deterministisch pro Stern (Index-basiert), Dauer 2,6-4,1s gestaffelt.
        svg += '<circle class="pvc-star" data-ph="' + ((i * 0.47) % 3.2).toFixed(2) + '" data-dur="' + (2.6 + (i % 4) * 0.5).toFixed(1) + '" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (i % 3 === 0 ? 1.8 : 1.2) + '" fill="#ffffff"/>';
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
    // Sonnenlauf-Bogen (Option show_sun_path, Standard an): die heutige
    // Sonnenbahn als gestrichelte Linie — berechnet aus zone.home (Breite/
    // Laenge) + heutigem Datum mit derselben Physik und Abbildung wie die
    // Sonne (pvcSunPath/pvcSunXY). Tag: dunkelgraue, Nacht: helle Striche.
    if (cfg.show_sun_path !== false && zoneLat !== null && zoneLon !== null) {
      const pathPts = pvcSunPath(zoneLat, zoneLon, dayOfYear);
      if (pathPts.length > 1) {
        let dPath = '';
        for (let i = 0; i < pathPts.length; i++) {
          const xy = pvcSunXY(pathPts[i][0], pathPts[i][1]);
          dPath += (i === 0 ? 'M' : 'L') + xy[0].toFixed(1) + ' ' + xy[1].toFixed(1);
        }
        svg += '<path d="' + dPath + '" fill="none" stroke="' + (isNight ? '#cbd5e1' : '#334155') +
          '" stroke-opacity="' + (isNight ? '0.45' : '0.5') + '" stroke-width="1.5" stroke-dasharray="7 5"/>';
      }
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
      svg += '<text x="' + mx + '" y="' + (my + 36) + '" text-anchor="middle" font-size="11" style="fill:' + sec + '">' + T.night + '</text>';
    } else {
      // Neue Sonne (Kawaii-Gesicht inkl. Strahlen) als Bild, doppelte Groesse (r~36).
      // Bei aktiver PV dreht sie langsam; Rotation laeuft per requestAnimationFrame (_startSpin),
      // damit sie NICHT bei jedem hass-Update/Re-Render von vorn beginnt.
      // Strahlen rotieren, Koerper (mit Gesicht) bleibt still
      const sunR = 36, sunBox = sunR * 2;
      const bodyR = Math.round(sunR * 0.71), bodyBox = bodyR * 2;
      svg += '<g' + (sunOn ? ' class="pvc-spin" data-ox="' + sunX.toFixed(1) + '" data-oy="' + sunY.toFixed(1) + '"' : '') + ' opacity="' + (sunOn ? 1 : 0.4) + '">';
      svg += '<image href="data:image/png;base64,' + PVC_RAYS_B64 + '" x="' + (sunX - sunR).toFixed(0) + '" y="' + (sunY - sunR).toFixed(0) + '" width="' + sunBox + '" height="' + sunBox + '"/>';
      svg += '</g>';
      svg += '<image href="data:image/png;base64,' + PVC_SUN_BODY_B64 + '" x="' + (sunX - bodyR).toFixed(0) + '" y="' + (sunY - bodyR).toFixed(0) + '" width="' + bodyBox + '" height="' + bodyBox + '" opacity="' + (sunOn ? 1 : 0.4) + '"/>';
    }

    const mk = (id, c) => '<marker id="ar' + id + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="' + c + '"/></marker>';
    svg += '<defs>' + mk('a', AMBER) + mk('b', AC) + mk('c', CHG) + mk('d', DIS) + mk('e', IMP) + mk('f', EXP) + '</defs>';

    // Pfeile werden gesammelt und NACH den Karten gezeichnet (damit sie nicht verdeckt werden)
    let flows = '';
    const allFlows = !!(cfg.show_all_arrows);
    // Optionale Blöcke (PV 1-4): Box + Pfeil nur, wenn die Entität in der
    // Config gesetzt ist — show_all_arrows erzwingt alle Boxen/Pfeile (Debug)
    const wr3On = allFlows || !!(cfg.entities && cfg.entities.wr_dc3);
    // Optionaler 4. String: gleiches Schema wie wr3, Box unten links vom WR
    const wr4On = allFlows || !!(cfg.entities && cfg.entities.wr_dc4);
    // PV 1/PV 2 sind optional wie wr3: Box + Pfeil nur, wenn die Entität
    // in der Config gesetzt ist (kein Default-Rendering mit „0 W“)
    const ostOn = allFlows || !!(cfg.entities && cfg.entities.pv_dc1);
    const westOn = allFlows || !!(cfg.entities && cfg.entities.pv_dc2);
    // PV -> WR (PV 1 links, PV 2 Mitte, PV 3 rechts)
    // show_all_arrows: Pfeile auch ohne konfigurierte Entität zeichnen (Dummy-Wert 20)
    const fw = (v) => (allFlows && !(v >= 15) ? 20 : v);
    if (ostOn) flows += flow('a', 160, 158, 290, 212, AMBER, fw(dcOst));
    // PV 2 (Mitte) -> WR: senkrecht auf die WR-Mitte (334)
    if (westOn) flows += flow('a', 334, 158, 334, 212, AMBER, fw(dcWest));
    // PV 3 (rechts) -> WR: DC-Pfeil wie bei PV 1/PV 2
    if (wr3On) flows += flow('a', 500, 158, 378, 212, AMBER, fw(wrDc3));
    // 4. String (unten links vom WR) -> WR: eigener DC-Pfeil
    if (wr4On) flows += flow('a', 162, 300, 278, 276, AMBER, fw(wrDc4));
    // WR -> Haus
    flows += flow('b', 410, 242, 538, 242, AC, kAc);
    // OpenDTU -> Haus
    flows += flow('b', 715, 178, 662, 206, AC, bkw);
    // Netz <-> Haus: Bezug kommt von der NETZ-Seite, Einspeisung von der Haus-Seite (ueber der Klemme)
    if (importing || allFlows) flows += flow('e', 688, 344, 640, 286, IMP, importing ? grid : 20);
    // Einspeisung von beiden WRs zum Netz, aufgeteilt nach AC-Anteil.
    // Normal: Pfeil nur, wenn der jeweilige WR selbst Leistung liefert.
    // "Leistet" = Sensor ok UND Wert >= 15 W (gleiches Gate wie alle anderen Pfeile);
    // AC kann negativ sein (Einspeisung), daher Betragsvergleich.
    // show_all_arrows (Debug): beide Einspeisepfeile + Labels werden IMMER gezeichnet,
    // auch wenn ein WR gerade 0 W / NA liefert (Dummy-Breite 20).
    let kEx = 0, fEx = 0;
    const kOn = ok(eid('wr_ac')) && Math.abs(kAc) >= 15, fOn = ok(eid('bkw_ac')) && Math.abs(bkw) >= 15;
    if (exporting || allFlows) {
      const ex = exporting ? -grid : 0;
      const tot = Math.max(1, Math.abs(kAc) + Math.abs(bkw));
      kEx = exporting ? ex * Math.abs(kAc) / tot : 120;
      fEx = exporting ? ex - kEx : 80;
      if (kOn || allFlows) flows += flow('f', 410, 262, 648, 358, EXP, exporting ? Math.max(kEx, 20) : 20);
      if (fOn || allFlows) flows += flow('f', 795, 184, 756, 344, EXP, exporting ? Math.max(fEx, 20) : 20);
    }
    // OpenDTU-Überschuss -> WR (lädt BYD-Akku) — führt unter der PV-West-Fläche entlang
    const spX1 = 690, spY1 = 168, spX2 = 410, spY2 = 225;
    if (surplusToBatt || allFlows) flows += flow('b', spX1, spY1, spX2, spY2, AC, surplusToBatt ? hoymilesSurplus : 60);
    // Batterie: Pfeile kommen wie zuvor vom WR, docken oben an der Batterie
    // aber leicht versetzt an (Laden links, Entladen rechts von der Mitte)
    if (charging || allFlows) flows += flow('c', 321, 276, 321, 334, CHG, charging ? -battP : 35);
    if (discharging || allFlows) flows += flow('d', 345, 334, 345, 276, DIS, discharging ? battP : 35);

    if (ostOn) svg += box(90, 98, 140, 60, lbl(160, 118, sl('pv1_title', 'PV 1'), 13, sec) + lbl(160, 140, f(dcOst) + ' W', 17, '', 700, mi('pv_dc1')) + lbl(160, 153, sl('pv1_sub', T.pv1Sub), 10, sec));
    // PV-2-Box in der Mitte (PV2/PV3 getauscht wie im Kodi-Addon v2.1.8):
    // gleicher Stil wie PV 1 (Titel, DC-Wert groß, kWp-Unterschrift) — kein eigener AC-Wert
    if (westOn) svg += box(266, 98, 136, 60, lbl(334, 118, sl('pv2_title', 'PV 2'), 13, sec) + lbl(334, 140, f(dcWest) + ' W', 17, '', 700, mi('pv_dc2')) + lbl(334, 153, sl('pv2_sub', T.pv2Sub), 10, sec));
    // Optionaler 4. String: unten links vom WR, gleicher Stil wie wr3 (Titel, DC-Wert, kWp)
    if (wr4On) {
      const wr4Sub = sl('wr4_sub', '');
      svg += box(94, 300, 136, 60, lbl(162, 320, sl('wr4_title', 'PV 4'), 13, sec) + lbl(162, 342, f(wrDc4) + ' W', 17, '', 700, mi('wr_dc4')) + (wr4Sub ? lbl(162, 355, wr4Sub, 10, sec) : ''));
    }
    // PV-3-Box rechts (PV2/PV3 getauscht wie im Kodi-Addon v2.1.8):
    // optionaler Block, gleicher Stil wie die mittlere PV-Box
    if (wr3On) {
      const wr3Sub = sl('wr3_sub', '');
      svg += box(430, 98, 140, 60, lbl(500, 118, sl('wr3_title', 'PV 3'), 13, sec) + lbl(500, 140, f(wrDc3) + ' W', 17, '', 700, mi('wr_dc3')) + (wr3Sub ? lbl(500, 153, wr3Sub, 10, sec) : ''));
    }
    // Nur belegte Kanäle anzeigen (verfügbare Entität UND Wert != 0); leere Kanäle entfallen
    // Balkonkraftwerk-Kanäle: 2 Zeilen, pro Zeile max. 2 Kanäle
    const chList = [['bkw_ch1', ch1], ['bkw_ch2', ch2], ['bkw_ch3', ch3], ['bkw_ch4', ch4]];
    const chActive = chList.filter((c) => ok(eid(c[0])) && c[1] !== 0);
    const chTxt = chActive.map((c) => 'CH' + c[0].replace('bkw_ch', '') + ' ' + f(c[1])).join(' · ');
    const chLines = [];
    if (chActive.length) {
      for (let i = 0; i < chActive.length; i += 2) {
        chLines.push(chActive.slice(i, i + 2).map((c) => 'CH' + c[0].replace('bkw_ch', '') + ' ' + f(c[1])).join(' · '));
      }
    } else {
      chLines.push(odOnline ? T.noChannels : T.channelsOffline);
    }
    let bkwBox = lbl(777, 106, sl('bkw_title', T.bkwTitle), 11, sec, 600) + lbl(777, 122, sl('bkw_sub', 'OpenDTU (Hoymiles)'), 10, sec) + lbl(777, 142, f(bkw) + ' W AC', 15, '', 700, mi('bkw_ac'));
    let chY = 157;
    chLines.forEach((ln) => { bkwBox += lbl(777, chY, ln, 8.5, sec); chY += 11; });
    bkwBox += lbl(777, chY + 3, sl('bkw_wp', '3× 430 Wp'), 9, sec);
    const bkwH = 88 + Math.max(0, chLines.length - 1) * 11;
    svg += box(690, 90, 175, bkwH, bkwBox);
    // WR mittig unter der PV-2-Box (Mitte x=334)
    svg += box(258, 212, 152, 64, lbl(334, 231, sl('wr_title', T.wrTitle), 13, sec) + lbl(334, 252, f(kAc) + ' W AC', 16, '', 700, mi('wr_ac')) + lbl(334, 268, 'DC ' + f(dcOst + dcWest) + ' W', 10, sec));
    svg += box(540, 206, 160, 80, lbl(620, 226, sl('house_title', T.houseTitle), 13, sec) + lbl(620, 250, f(house) + ' W', 17, '', 700, mi('house')) + lbl(620, 268, sl('house_sub', T.houseSub), 10, sec));

    // Batterie mittig unter dem WR (x-Mitte 334, wie die WR-Box)
    const bh = 94 * soc / 100;
    const by = 348 + (94 - bh);
    const bcol = charging ? CHG : discharging ? DIS : '#64748b';
    svg += '<rect x="320" y="336" width="26" height="8" rx="2" fill="rgba(128,128,128,0.6)"/>';
    svg += '<rect x="298" y="344" width="70" height="106" rx="10" fill="var(--ha-card-background, var(--card-background-color, #ffffff))" stroke="rgba(128,128,128,0.5)" stroke-width="2"/>';
    svg += '<rect class="' + ((charging || discharging) ? 'pvc-pulse' : '') + '" x="304" y="' + by.toFixed(1) + '" width="58" height="' + Math.max(0, bh).toFixed(1) + '" rx="6" fill="' + bcol + '" opacity="0.85"/>';
    // Batterie-Text mit dunkler Kontur (paint-order:stroke), damit es auch auf pulsierender Fuellung lesbar bleibt.
    // ent-Parameter wie bei lbl (Entitaet-ID fuer Klick-Dialog oder '' fuer keinen).
    const lblO = (x, y, t, size, fill, weight, ent) => '<text class="pvc-out' + (ent ? ' pvc-cl' : '') + '"' + (ent ? ' data-ent="' + esc(ent) + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + ((size || 12) * 1.35) + '"' + (weight ? ' font-weight="' + weight + '"' : '') + ' style="fill:' + (fill || 'var(--primary-text-color)') + '">' + t + '</text>';
    svg += lblO(333, 400, Math.round(soc) + ' %', 19, '', 700, mi('battery_soc'));
    svg += lblO(333, 418, (charging ? '+' : discharging ? '−' : '') + f(Math.abs(battP)) + ' W', 12, '', 600, mi('battery_power'));
    svg += lblO(333, 434, charging ? T.charging : discharging ? T.discharging : T.idle, 10, charging ? CHG : discharging ? DIS : '#ffffff', 600);
    svg += lblO(333, 468, sl('battery_label', T.batteryLabel) + ' · ' + dec(kwh, 1) + ' kWh' + (capKwh > 0 ? ' / ' + dec(capKwh, 1) + ' kWh' : ''), 11, '', 600);

    const gdir = importing ? [T.gridImport, IMP] : exporting ? [T.gridExport, EXP] : ['—', sec];
    // Netz-Detailzeile: L1/L2/L3-Spannung und Frequenz einzeln klickbar
    // (mehrere <tspan> mit je eigener Entitaet in einem <text>).
    const spT = (t, ent) => ent ? '<tspan' + miAttr(ent) + '>' + t + '</tspan>' : '<tspan>' + t + '</tspan>';
    const gridDetail = lbl(745, 428,
      spT('L1 ', '') + spT(Math.round(vA), mi('grid_v_a')) +
      spT(' · L2 ', '') + spT(Math.round(vB), mi('grid_v_b')) +
      spT(' · L3 ', '') + spT(Math.round(vC), mi('grid_v_c')) +
      spT(' V · ', '') + spT(dec(hz, 2), mi('grid_hz')) + spT(' Hz', ''),
      8, sec);
    svg += box(650, 344, 190, 106, lbl(745, 364, sl('grid_title', T.gridTitle), 12, sec) + lbl(745, 386, f(Math.abs(grid)) + ' W', 16, '', 700, mi('grid')) + lbl(745, 402, gdir[0], 11, gdir[1], 600) + gridDetail);
    // Alle Pfeile (auch bedingte)obersten Layer — NACH allen Karten gezeichnet
    svg += flows;
    // Label-Positionen an die neuen Pfeil-Endpunkte anpassen
    if ((exporting || allFlows) && kEx > 5 && (kOn || allFlows)) {
      let ang = Math.atan2(358 - 262, 648 - 410) * 180 / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      svg += '<text x="' + ((410 + 648) / 2).toFixed(0) + '" y="' + ((262 + 358) / 2 - 10).toFixed(0) + '" text-anchor="middle" font-size="13.5" font-weight="600" transform="rotate(' + ang.toFixed(1) + ' ' + ((410 + 648) / 2).toFixed(0) + ' ' + ((262 + 358) / 2 - 10).toFixed(0) + ')" style="fill:' + EXP + '">' + T.gridExport + '</text>';
    }
    if ((exporting || allFlows) && fEx > 5 && (fOn || allFlows)) {
      const ang = Math.atan2(344 - 184, 756 - 795) * 180 / Math.PI;
      svg += '<text x="' + ((795 + 756) / 2 + 14).toFixed(0) + '" y="' + ((184 + 344) / 2).toFixed(0) + '" text-anchor="middle" font-size="13.5" font-weight="600" transform="rotate(' + ang.toFixed(1) + ' ' + ((795 + 756) / 2 + 14).toFixed(0) + ' ' + ((184 + 344) / 2).toFixed(0) + ')" style="fill:' + EXP + '">' + T.gridExport + '</text>';
    }
    if (surplusToBatt || allFlows) {
      let ang = Math.atan2(spY2 - spY1, spX2 - spX1) * 180 / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      const mx = (spX1 + spX2) / 2, my = (spY1 + spY2) / 2 - 10;
      svg += '<text x="' + mx.toFixed(0) + '" y="' + my.toFixed(0) + '" text-anchor="middle" font-size="13.5" font-weight="600" transform="rotate(' + ang.toFixed(1) + ' ' + mx.toFixed(0) + ' ' + my.toFixed(0) + ')" style="fill:' + AC + '">' + T.chargeSurplus + '</text>';
    }

    const kwhFmt = (v) => dec(v, 1) + ' kWh';
    if (cfg.footer !== false) {
      svg += lbl(450, 498, sl('footer_autarky', T.footerAutarky) + Math.round(autarky) + ' %   ·   ' + sl('footer_pv', T.footerPv) + f(pvDc) + ' W   ·   ' + sl('footer_export', T.footerExport) + kwhFmt(expDay), 12, sec);
      svg += lbl(450, 516, sl('footer_wr', T.footerWr) + kwhFmt(kDay) + '   ·   ' + sl('footer_bkw', T.footerBkw) + kwhFmt(fDay) + '   ·   ' + new Date().toLocaleTimeString(langEn ? 'en-GB' : 'de-DE', { hour: '2-digit', minute: '2-digit' }), 12, sec);
    }

    this.style.display = 'block';
    this.style.width = '100%';
    this.style.boxSizing = 'border-box';
    // Breite/Hoehe: Default = volle Kartenbreite (Hoehe aus viewBox).
    // Overrides: max_width (px), width (z.B. "75%"), aspect (Seitenverhaeltnis).
    const c = this._c || {};
    const maxW = parseFloat(c.max_width);
    const asp = parseFloat(c.aspect);
    const width = c.width;
    let cardStyle = 'display:block;box-sizing:border-box;margin-left:auto;margin-right:auto';
    if (width) {
      cardStyle += ';width:' + width;
    } else {
      cardStyle += ';width:100%';
    }
    if (!isNaN(maxW) && maxW > 0) cardStyle += ';max-width:' + maxW + 'px';
    if (!isNaN(asp) && asp > 0) cardStyle += ';aspect-ratio:' + asp;
    const html = '<ha-card style="' + cardStyle + '">' +
      '<style>.pvc-out{paint-order:stroke;stroke:#000000;stroke-width:3px;stroke-linejoin:round}.pvc-cl{cursor:pointer}.pvc-cl:hover{opacity:0.75}.pvc-f{stroke-dasharray:9 13}.pvc-pulse{animation:pvc-pls 1.6s ease-in-out infinite}@keyframes pvc-pls{0%,100%{opacity:0.9}50%{opacity:0.4}}</style>' +
      '<svg viewBox="0 0 900 528" style="width:100%;height:auto;display:block">' + svg + '</svg></ha-card>';
    if (html === this._last) return;
    this._last = html;
    this.innerHTML = html;
    this._startAnim();
  }

  // Animationen per rAF: Winkel (Sonne), Wolkenposition und Flow-Pfeile zaehlen ueber
  // Re-Renders hinweg weiter (this._rot / this._cloudT / this._flowT); die Wolken laufen
  // von links nach rechts und wrappen an der rechten Kante wieder nach links.
  _startAnim() {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    const spin = this.querySelector('svg .pvc-spin');
    const clouds = Array.from(this.querySelectorAll('svg .pvc-cloud'));
    const hasFlows = this.querySelector('svg .pvc-f') !== null;
    const hasStars = this.querySelector('svg .pvc-star') !== null;
    if (!spin && clouds.length === 0 && !hasFlows && !hasStars) return;
    let last = null;
    const step = (t) => {
      // Flow-Pfeile werden pro Frame neu abgefragt: beim Re-Render (innerHTML) werden
      // neue Pfeil-Elemente erzeugt; eine einmalige Query greift sonst ins Leere und
      // die Pfeile laufen statisch.
      const flows = Array.from(this.querySelectorAll('svg .pvc-f'));
      const stars = Array.from(this.querySelectorAll('svg .pvc-star'));
      const alive = (spin && spin.isConnected) || clouds.some((el) => el.isConnected) || flows.length > 0 || stars.length > 0;
      if (!alive) { this._raf = null; return; }
      if (last === null) last = t;
      const dt = Math.min(0.25, (t - last) / 1000); // Tab-Wechsel abfedern
      last = t;
      this._cloudT = (this._cloudT || 0) + dt;
      if (spin && spin.isConnected) {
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
      // Flow-Pfeile: Dash-Offset pro Pfeil WIRD INTEGRIERT (acc += dt * 22/dur),
      // statt aus der globalen Zeit zu berechnen: data-dur folgt der aktuellen
      // Leistung — mit der alten Formel (_flowT/dur*22 + ph) sprang die Position
      // bei JEDER Wert_aenderung (anderer Teiler + ph aus dem live Wert).
      // Integration laesst die Position stetig; nur die Geschwindigkeit ändert
      // sich. Acc ueberlebt Re-Renders (this._flowAcc, Schluessel = data-k).
      if (!this._flowAcc) this._flowAcc = {};
      for (const el of flows) {
        const dur = parseFloat(el.getAttribute('data-dur')) || 2;
        const ph = parseFloat(el.getAttribute('data-ph')) || 0;
        const k = el.getAttribute('data-k') || el.getAttribute('d');
        const acc = (this._flowAcc[k] || 0) + dt * 22 / dur;
        this._flowAcc[k] = acc;
        el.setAttribute('stroke-dashoffset', (-((acc + ph) % 22)).toFixed(2));
      }
      this._flowT = (this._flowT || 0) + dt;
      // Sterne: Funkeln (Opacity-Sinus) pro Frame, Phase/Dauer aus Daten-Attributen —
      // uebersteht Re-Renders, damit das Funkeln nicht zurueckgesetzt wird.
      for (const el of stars) {
        const dur = parseFloat(el.getAttribute('data-dur')) || 3;
        const ph = parseFloat(el.getAttribute('data-ph')) || 0;
        const op = 0.55 + 0.4 * Math.sin((this._flowT + ph) * 2 * Math.PI / dur);
        el.setAttribute('opacity', op.toFixed(2));
      }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  disconnectedCallback() {
    // rAF-Loop stoppen, wenn die Card aus dem DOM entfernt wird
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
  }
}

class PvFlowCardEditor extends HTMLElement {
  // HA setzt dem Editor-Element das hass-Objekt (hui-element-editor). Daraus
  // wird die Entitaets-Auswahlliste fuer die Entitaets-Felder gebaut.
  set hass(h) {
    this._hass = h;
    this._refreshEntityList();
  }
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
  _ent(key, label, dflt, hint, units, domain) { return { key, label, dflt, hint: hint || '', units: units || null, domain: domain || null }; }
  _lbl(key, label, dflt, hint) { return { key, label, dflt, hint: hint || '' }; }
  // Entitäten/Labels sind nach Wechselrichter/Anlage gruppiert (Kategorie-Keys
  // matching die render-Kategorien). Neue Keys hier eintragen (PROMPT-Regel 6).
  // Bei Entitäten-Feldern steuern `units` (erlaubte unit_of_measurement) bzw.
  // `domain` die gefilterte Auswahlliste im Editor (siehe _refreshEntityList).
  _defs() {
    const W = ['W', 'kW'];            // Leistung (AC/DC)
    const E = ['kWh', 'Wh'];          // Tages-/Energiezähler
    return {
      entities: [
        { cat: 'Haupt WR', items: [
          this._ent('pv_dc1', 'PV 1 (DC, optional)', '', 'sensor.dein_erster_string', W),
          this._ent('pv_dc2', 'PV 2 (DC, optional)', '', 'sensor.dein_zweiter_string', W),
          this._ent('wr_dc3', 'PV 3 (DC, optional)', '', 'sensor.dein_dritter_string', W),
          this._ent('wr_dc4', 'PV 4 (DC, optional)', '', 'sensor.dein_vierter_string', W),
          this._ent('wr_ac', 'WR AC', 'sensor.wechselrichter_ac_power', '', W),
          this._ent('battery_power', 'Batterie Leistung', 'sensor.wechselrichter_battery_power', '', W),
          this._ent('battery_soc', 'Batterie SoC', 'sensor.wechselrichter_battery_soc', '', ['%']),
          this._ent('battery_kwh', 'Batterie kWh (Entität, optional)', '', 'überschreibt die Berechnung aus SoC × Kapazität', ['kWh']),
          this._ent('autarky_day', 'Autarkie heute', 'sensor.wechselrichter_autarky_day', '', ['%']),
          this._ent('wr_day', 'WR Ertrag Tag 1', 'sensor.wechselrichter_energy_pv1_day', '', E),
          this._ent('wr_day2', 'WR Ertrag Tag 2', 'sensor.wechselrichter_energy_pv2_day', '', E),
          this._ent('wr_dc3_day', 'WR Ertrag Tag 3 (optional)', '', 'sensor.dein_dritter_string_tag', E),
          this._ent('wr_dc4_day', 'WR Ertrag Tag 4 (optional)', '', 'sensor.dein_vierter_string_tag', E),
        ] },
        { cat: 'Balkonkraftwerk', items: [
          this._ent('bkw_ac', 'BKW AC', 'sensor.opendtu_ac_power', '', W),
          this._ent('bkw_ch1', 'BKW CH1', 'sensor.bkw_ch1_power', '', W),
          this._ent('bkw_ch2', 'BKW CH2', 'sensor.bkw_ch2_power', '', W),
          this._ent('bkw_ch3', 'BKW CH3', 'sensor.bkw_ch3_power', '', W),
          this._ent('bkw_ch4', 'BKW CH4', 'sensor.bkw_ch4_power', '', W),
          this._ent('bkw_dc', 'BKW DC', 'sensor.opendtu_dc_power', '', W),
          this._ent('bkw_day', 'BKW Ertrag Tag', 'sensor.opendtu_yield_day', '', E),
        ] },
        { cat: 'Netz', items: [
          this._ent('grid', 'Netz', 'sensor.ksem_ac_meter_watts', '', W),
          this._ent('grid_hz', 'Netz Hz', 'sensor.ksem_ac_meter_hz', '', ['Hz']),
          this._ent('grid_v_a', 'Netz L1', 'sensor.ksem_ac_meter_phase_voltage_an', '', ['V']),
          this._ent('grid_v_b', 'Netz L2', 'sensor.ksem_ac_meter_phase_voltage_bn', '', ['V']),
          this._ent('grid_v_c', 'Netz L3', 'sensor.ksem_ac_meter_phase_voltage_cn', '', ['V']),
          this._ent('export_day', 'Einspeisung Tag', 'sensor.keller_wye_connect_three_phase_abcn_meter_ksem_einspeisung_tag', '', E),
        ] },
        { cat: 'Haus & Sonne', items: [
          this._ent('house', 'Haus', 'sensor.hausenergie_geglattet', '', W),
          this._ent('sun', 'Sonne', 'sun.sun', '', null, 'sun'),
        ] },
      ],
      labels: [
        { cat: 'Haupt WR', items: [
          this._lbl('wr_title', 'WR Titel', 'Haupt WR'),
          this._lbl('pv1_title', 'PV 1 Titel', 'PV 1'),
          this._lbl('pv1_sub', 'PV 1 Sub', '6,15 kWp'),
          this._lbl('pv2_title', 'PV 2 Titel', 'PV 2'),
          this._lbl('pv2_sub', 'PV 2 Sub', '6,15 kWp'),
          this._lbl('wr3_title', 'PV 3 Titel', 'PV 3'),
          this._lbl('wr3_sub', 'PV 3 Sub (kWp)', '', '4,60 kWp'),
          this._lbl('wr4_title', 'PV 4 Titel', 'PV 4'),
          this._lbl('wr4_sub', 'PV 4 Sub (kWp)', '', '4,60 kWp'),
          this._lbl('battery_label', 'Batterie Label', 'Speicher'),
        ] },
        { cat: 'Balkonkraftwerk', items: [
          this._lbl('bkw_title', 'BKW Titel', 'Balkonkraftwerk'),
          this._lbl('bkw_sub', 'BKW Sub', 'OpenDTU (Hoymiles)'),
          this._lbl('bkw_wp', 'BKW Wp', '3× 430 Wp'),
        ] },
        { cat: 'Netz', items: [
          this._lbl('grid_title', 'Netz Titel', 'Netz (KSEM)'),
        ] },
        { cat: 'Haus & Sonne', items: [
          this._lbl('house_title', 'Haus Titel', 'Haus'),
          this._lbl('house_sub', 'Haus Sub', 'Verbrauch (geglättet)'),
        ] },
        { cat: 'Fußzeile', items: [
          this._lbl('footer_autarky', 'Fußzeile Autarkie', 'Autarkie heute '),
          this._lbl('footer_pv', 'Fußzeile PV', 'PV gesamt '),
          this._lbl('footer_export', 'Fußzeile Einspeisung', 'Einspeisung heute '),
          this._lbl('footer_wr', 'Fußzeile WR', 'Haupt-WR heute '),
          this._lbl('footer_bkw', 'Fußzeile BKW', 'Balkonkraftwerk heute '),
        ] },
      ],
    };
  }

  setConfig(config) {
    this._config = config || {};
    // Beim ersten setConfig komplett rendern; danach NUR die Werte synchronisieren,
    // die sich durch die Eingabe geaendert haben. Ein Total-Re-Render (innerHTML)
    // bei jedem Tastendruck wuerde die fokussierte Eingabezeile zerstoeren und der
    // Fokus aus dem Feld springen (HA schickt die Config nach jeder Eingabe zurueck).
    if (!this._rendered) {
      this._render();
      this._rendered = true;
    } else {
      this._syncValues();
    }
  }

  // Flache Lookup-Tabelle: key -> { kind, dflt } (fuer den Sync nach setConfig-Echo)
  _defIndex() {
    if (!this._defIdx) {
      const defs = this._defs();
      const idx = {};
      for (const g of defs.entities) for (const d of g.items) idx[d.key] = { kind: 'entities', dflt: d.dflt || '' };
      for (const g of defs.labels) for (const d of g.items) idx[d.key] = { kind: 'labels', dflt: d.dflt || '' };
      this._defIdx = idx;
    }
    return this._defIdx;
  }

  // Aktualisiert nach setConfig-Echo nur die Felder, deren Wert sich zurueckgemeldet
  // hat. Aktive Eingaben (document.activeElement) und Felder mit ungespeicherter
  // Aenderung (Draft) werden uebersprungen, damit die laufende Eingabe nicht
  // ueberschrieben wird. Felder zeigen nur den GESPEICHERTEN Wert; ist keiner
  // gespeichert, bleiben sie leer (der Default steht grau als Placeholder da).
  // Keine DOM-Struktur-Aenderung => Fokus bleibt im aktuellen Feld.
  _syncValues() {
    const cfg = this._config || {};
    const idx = this._defIndex();
    for (const inp of this.querySelectorAll('input[data-kind][data-key]')) {
      if (inp === document.activeElement) continue;
      if (this._draft && this._draft.has(inp)) continue; // ungespeicherte Eingabe
      const kind = inp.getAttribute('data-kind');
      const key = inp.getAttribute('data-key');
      const meta = idx[key];
      if (!meta || meta.kind !== kind) continue;
      const stored = cfg[kind] ? cfg[kind][key] : undefined;
      const has = stored !== undefined && stored !== null && stored !== '';
      const want = has ? String(stored) : '';
      if (inp.value !== want) inp.value = want;
    }
    // Checkboxen mitfuehren (grid_invert / show_all_arrows / footer / show_sun_path)
    const boxes = {
      grid_invert: cfg.grid_invert === true,
      show_all_arrows: cfg.show_all_arrows === true,
      footer: cfg.footer !== false,
      show_sun_path: cfg.show_sun_path !== false,
    };
    for (const cb of this.querySelectorAll('input[type=checkbox][data-opt]')) {
      const opt = cb.getAttribute('data-opt');
      if (opt in boxes && cb.checked !== boxes[opt]) cb.checked = boxes[opt];
    }
    // Sprach-Dropdown mitfuehren
    const sel = this.querySelector('select[data-opt="language"]');
    if (sel) {
      const want = cfg.language === 'en' ? 'en' : 'de';
      if (sel.value !== want) sel.value = want;
    }
  }

  connectedCallback() {
    // Falls die Config vor dem Einfuegen in den DOM kam (HA kann setConfig vor
    // connectedCallback aufrufen), jetzt erst rendern - sonst bleibt das Feld leer.
    if (!this._rendered && this._config) {
      this._render();
      this._rendered = true;
    }
  }

  // Entitaets-Auswahllisten aus den in HA vorhandenen Entitaeten bauen, pro
  // Feld gefiltert nach den im Def hinterlegten Moeglichkeiten: `units` =
  // erlaubte unit_of_measurement (z.B. Leistungsfelder nur W/kW), `domain` =
  // nur Entitaeten dieser Domain (z.B. sun.* fuer das Sonnenfeld). Laeuft bei
  // jeder hass-Aenderung, baut aber nur neu, wenn sich die Anzahl der
  // Entitaeten geaendert hat - der Dialog ist transient, keine Dauerlast.
  // Ergebnis liegt in this._entOptions (key -> [{id, name}]). Die Auswahl im
  // Editor macht die eigene Liste (_openEntDrop/_renderEntDrop), NICHT die
  // native datalist: Android Chrome und iOS Safari zeigen deren Dropdown
  // nicht - auf Tablets/Geraeten per Touch waere sonst keine Auswahl moeglich.
  _refreshEntityList() {
    const states = (this._hass && this._hass.states) || null;
    if (!states) return;
    const ids = Object.keys(states);
    if (this._entListCount === ids.length) return;
    this._entListCount = ids.length;
    ids.sort();
    const defs = this._defs();
    const map = {};
    for (const g of defs.entities) {
      for (const d of g.items) {
        const list = [];
        for (const id of ids) {
          const st = states[id];
          if (d.domain) {
            if (id.indexOf(d.domain + '.') !== 0) continue;
          } else if (d.units) {
            const u = st && st.attributes ? st.attributes.unit_of_measurement : null;
            if (!u || d.units.indexOf(u) === -1) continue;
          }
          const fn = st && st.attributes ? st.attributes.friendly_name : null;
          list.push({ id: id, name: fn || '' });
        }
        map[d.key] = list;
      }
    }
    this._entOptions = map;
    // Offene Auswahl nachziehen, falls gerade eine geoeffnet ist
    if (this._entOpenFor) this._renderEntDrop(this._entOpenFor);
  }

  // ---- Entitaets-Auswahlliste (touch-tauglich) ----
  // Tap aufs Feld oeffnet die Liste (auf die Feld-Kandidaten gefiltert),
  // Tippen verfeinert, Tap auf einen Eintrag uebernimmt die Entity-ID sofort.
  // Pfeiltasten/Enter/Escape steuern zusaetzlich. Die Liste schliesst nicht
  // bei blur/focusout (beim Tap feuert blur VOR dem click; ein verzoegertes
  // Schliessen liess Taps auf langsamen Geraeten verfehlen und unterbrach
  // Scroll-Gesten), sondern nur durch: Tap ausserhalb, Fokus auf ein anderes
  // Element, Auswahl selbst, Escape.

  _openEntDrop(inp) {
    this._closeEntDrops();
    this._entSel = -1;
    this._renderEntDrop(inp);
  }

  _closeEntDrops() {
    this._entOpenFor = null;
    this._entSel = -1;
    for (const d of this.querySelectorAll('.pvc-drop')) { d.style.display = 'none'; d.innerHTML = ''; }
  }

  _renderEntDrop(inp) {
    const key = inp.getAttribute('data-key');
    const drop = this.querySelector('.pvc-drop[data-for="' + key + '"]');
    if (!drop) return;
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const all = (this._entOptions && this._entOptions[key]) || [];
    const q = (inp.value || '').trim().toLowerCase();
    const matches = [];
    for (const it of all) {
      if (q && it.id.toLowerCase().indexOf(q) === -1 && it.name.toLowerCase().indexOf(q) === -1) continue;
      matches.push(it);
    }
    let html = '';
    for (const it of matches.slice(0, 60)) {
      html += '<div class="pvc-di" data-v="' + esc(it.id) + '" style="padding:8px 10px;cursor:pointer;font-size:13px;line-height:1.3;border-top:1px solid var(--divider-color)">' +
        '<div style="color:var(--primary-text-color)">' + esc(it.id) + '</div>' +
        (it.name ? '<div style="color:var(--secondary-text-color);font-size:12px">' + esc(it.name) + '</div>' : '') +
        '</div>';
    }
    if (!matches.length) {
      html = '<div style="padding:8px 10px;font-size:12px;color:var(--secondary-text-color)">Keine passende Entität - das Feld bleibt frei textbar.</div>';
    } else if (matches.length > 60) {
      html += '<div style="padding:6px 10px;font-size:12px;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)">Erste 60 von ' + matches.length + ' Treffern - tippen zum Eingrenzen.</div>';
    }
    drop.innerHTML = html;
    // Platzierung: unter dem Feld; ist unten zu wenig Platz, darueber.
    const r = inp.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    if (below < 240 && r.top > below) {
      drop.style.top = 'auto'; drop.style.bottom = '100%'; drop.style.marginTop = '0'; drop.style.marginBottom = '2px';
    } else {
      drop.style.top = '100%'; drop.style.bottom = 'auto'; drop.style.marginTop = '2px'; drop.style.marginBottom = '0';
    }
    drop.style.display = 'block';
    this._entOpenFor = inp;
    this._entSel = -1;
  }

  _selectEntItem(inp, el) {
    const v = el.getAttribute('data-v');
    if (v == null) return;
    inp.value = v;
    this._closeEntDrops();
    if (!this._draft) this._draft = new Set();
    this._draft.add(inp);
    this._commitText(inp); // schreibt den Wert sofort in die Config
    // Bewusst KEIN inp.focus(): der Fokuswechsel wuerde focusin feuern und
    // die Liste direkt wieder oeffnen (Reopen-Bug).
  }

  _moveEntSel(dir) {
    const inp = this._entOpenFor;
    if (!inp) return;
    const drop = this.querySelector('.pvc-drop[data-for="' + inp.getAttribute('data-key') + '"]');
    if (!drop) return;
    const items = drop.querySelectorAll('.pvc-di');
    if (!items.length) return;
    let i = this._entSel + dir;
    if (i < 0) i = items.length - 1;
    if (i >= items.length) i = 0;
    for (const it of items) it.style.background = '';
    this._entSel = i;
    items[i].style.background = 'var(--secondary-background-color)';
    // Auswahl sichtbare halten
    const dr = drop.getBoundingClientRect();
    const er = items[i].getBoundingClientRect();
    if (er.top < dr.top) drop.scrollTop -= (dr.top - er.top);
    else if (er.bottom > dr.bottom) drop.scrollTop += (er.bottom - dr.bottom);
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
    const row = (kind, d, val, withList) => {
      // Feld zeigt nur den GESPEICHERTEN Wert; der Default steht grau als
      // Platzhalter daneben. Leeres Feld => Card nutzt den Default (bzw. den
      // Sprach-Default). Unveraendert bleiben heisst: nichts in die Config schreiben.
      // Entitaets-Felder (withList) bekommen zusaetzlich eine eigene
      // Touch-Auswahlliste (data-ent + .pvc-drop; siehe _openEntDrop),
      // gefiltert nach Einheit/Domain des Feldes (_refreshEntityList).
      const ph = d.dflt || d.hint || '';
      const inp = '<input type="text"' + (withList ? ' data-ent="1"' : '') + ' data-kind="' + kind + '" data-key="' + d.key + '" data-dflt="' + esc(d.dflt) + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '" style="' + (withList ? 'width:100%;box-sizing:border-box' : 'flex:1') + ';padding:6px 8px;border:1px solid var(--divider-color);border-radius:6px;background:var(--card-background-color);color:var(--primary-text-color)">'
      const field = withList
        ? '<div style="flex:1;position:relative;min-width:0">' + inp +
          '<div class="pvc-drop" data-for="' + d.key + '" style="display:none;position:absolute;left:0;right:0;z-index:30;max-height:260px;overflow:auto;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,.3)"></div>' +
          '</div>'
        : inp;
      return '<div style="display:flex;align-items:center;gap:8px;margin:4px 0">' +
        '<label style="flex:0 0 150px;font-size:13px;color:var(--secondary-text-color)">' + esc(d.label) + '</label>' +
        field +
        '</div>';
    };
    const section = (title, inner) => '<div style="margin:10px 0"><div style="font-weight:600;font-size:14px;margin:6px 0;border-bottom:1px solid var(--divider-color);padding-bottom:4px">' + title + '</div>' + inner + '</div>';

    let html = '<div style="padding:12px">';
    // Optionen
    html += section('Optionen',
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0">Sprache' +
        '<select data-opt="language" style="padding:6px 8px;border:1px solid var(--divider-color);border-radius:6px;background:var(--card-background-color);color:var(--primary-text-color)">' +
        '<option value="de"' + (cfg.language === 'en' ? '' : ' selected') + '>Deutsch (Standard)</option>' +
        '<option value="en"' + (cfg.language === 'en' ? ' selected' : '') + '>English</option>' +
        '</select></label>' +
        '<label style="display:flex;align-items:center;gap:8px;margin:4px 0">Gesamtkapazität Speicher (kWh)' +
        '<input type="number" data-opt="battery_capacity_kwh" step="0.1" min="0" placeholder="z. B. 7,7" style="width:100px;padding:6px 8px;border:1px solid var(--divider-color);border-radius:6px;background:var(--card-background-color);color:var(--primary-text-color)" value="' + (cfg.battery_capacity_kwh != null ? cfg.battery_capacity_kwh : '') + '"></label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="grid_invert"' + (cfg.grid_invert === true ? ' checked' : '') + '> Netz-Vorzeichen umdrehen (grid_invert)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="show_all_arrows"' + (cfg.show_all_arrows === true ? ' checked' : '') + '> Alle Pfeile dauerhaft einblenden (Debug)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="footer"' + (cfg.footer !== false ? ' checked' : '') + '> Fußzeile anzeigen</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:4px 0"><input type="checkbox" data-opt="show_sun_path"' + (cfg.show_sun_path !== false ? ' checked' : '') + '> Sonnenlauf-Bogen anzeigen</label>'
    );
    // Entities/Labels: nach Wechselrichter-Kategorie gruppiert
    let entHtml = '';
    for (const g of defs.entities) {
      let inner = '';
      for (const d of g.items) inner += row('entities', d, (cfg.entities && cfg.entities[d.key]) || '', true);
      entHtml += section(g.cat, inner);
    }
    html += section('Entitäten', entHtml);
    let lblHtml = '';
    for (const g of defs.labels) {
      let inner = '';
      for (const d of g.items) inner += row('labels', d, (cfg.labels && cfg.labels[d.key]) || '');
      lblHtml += section(g.cat, inner);
    }
    html += section('Beschriftungen', lblHtml);
    // Versions-Zeile am Editor-Ende: zeigt die laufende Card-Version als
    // Update-Check (der HA-Service-Worker cached /local/-Dateien bis 24 h,
    // ein Marktplatz-Pull ist daher nicht immer sofort sichtbar).
    html += '<div style="margin:14px 0 2px;text-align:right;font-size:11px;color:var(--secondary-text-color)">pv-flow-card v' + PVC_VERSION + '</div>';
    html += '</div>';
    this.innerHTML = html;
    // Entitaets-Auswahlliste (falls hass schon da ist) Fuellen; Count zuruecksetzen,
    // damit die (neue, leere) Liste auf jeden Fall befuellt wird.
    this._entListCount = -1;
    this._refreshEntityList();

    // Event-Delegation. Checkboxen/Sprach-Select wirken sofort; Textfelder
    // zuerst nur als Draft im Feld (gespeicherter Wert bleibt erhalten, Default
    // steht grau als Placeholder). Uebernommen wird per Feldwechsel (blur/change),
    // Enter oder Klick ausserhalb des Editors (z.B. Speichern). So landet beim
    // Speichern keine halbfertige Eingabe in der Config.
    this.oninput = (e) => {
      const t = e.target;
      if (t.tagName === 'SELECT' && t.getAttribute('data-opt') === 'language') {
        if (t.value === 'en') this._ecSet(this._config, ['language'], 'en'); else this._ecDel(this._config, ['language']);
        this._fire();
        return;
      }
      if (t.tagName !== 'INPUT') return;
      if (t.type === 'checkbox') {
        const opt = t.getAttribute('data-opt');
        if (opt === 'grid_invert') { if (t.checked) this._ecSet(this._config, ['grid_invert'], true); else this._ecDel(this._config, ['grid_invert']); }
        if (opt === 'show_all_arrows') { if (t.checked) this._ecSet(this._config, ['show_all_arrows'], true); else this._ecDel(this._config, ['show_all_arrows']); }
        if (opt === 'footer') { if (t.checked) this._ecDel(this._config, ['footer']); else this._ecSet(this._config, ['footer'], false); }
        if (opt === 'show_sun_path') { if (t.checked) this._ecDel(this._config, ['show_sun_path']); else this._ecSet(this._config, ['show_sun_path'], false); }
        this._fire();
        return;
      }
      if (t.type === 'number' && t.getAttribute('data-opt') === 'battery_capacity_kwh') {
        const v = parseFloat(t.value);
        if (v > 0) this._ecSet(this._config, ['battery_capacity_kwh'], v); else this._ecDel(this._config, ['battery_capacity_kwh']);
        this._fire();
        return;
      }
      if (t.type === 'text') {
        if (!this._draft) this._draft = new Set();
        this._draft.add(t);
        // Offene Auswahl beim Tippen mitfiltern
        if (t.getAttribute('data-ent') && this._entOpenFor === t) { this._entSel = -1; this._renderEntDrop(t); }
      }
    };
    // change (Feldwechsel) und Enter uebernehmen den Text aus dem Feld
    this.onchange = (e) => {
      const t = e.target;
      if (t.tagName === 'INPUT' && t.type === 'text') this._commitText(t);
    };
    this.onkeydown = (e) => {
      const t = e.target;
      if (t.tagName !== 'INPUT' || t.type !== 'text') return;
      // Bei offener Auswahlliste: Pfeile/Enter/Escape steuern die Liste
      if (this._entOpenFor === t) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); this._moveEntSel(e.key === 'ArrowDown' ? 1 : -1); return; }
        if (e.key === 'Escape') { e.preventDefault(); this._closeEntDrops(); return; }
        if (e.key === 'Enter' && this._entSel >= 0) {
          const drop = this.querySelector('.pvc-drop[data-for="' + t.getAttribute('data-key') + '"]');
          const el = drop ? drop.querySelectorAll('.pvc-di')[this._entSel] : null;
          if (el) { e.preventDefault(); this._selectEntItem(t, el); }
          return;
        }
      }
      if (e.key !== 'Enter') return;
      e.preventDefault();
      this._commitText(t);
    };
    // Tap auf ein Entitaets-Feld oeffnet dessen Auswahlliste (funktioniert
    // auch per Touch); Fokus auf ein anderes Element schliesst sie wieder.
    // focusin per addEventListener: die on*-Variante ist fuer dieses Event
    // nicht ueberall verdrahtet (in jsdom gar nicht).
    // Bewusst KEIN Schliessen bei blur/focusout: beim Tap auf einen Eintrag
    // feuert blur vor dem click - ein Schliessen hier (auch verzoegert) liess
    // den Tap auf langsamen Geraeten verfehlen und unterbrach Scroll-Gesten.
    // Geschlossen wird nur per Tap ausserhalb (pointerdown unten), Fokus-
    // wechsel (unten), Auswahl oder Escape.
    this._focusinH = (e) => {
      const t = e.target;
      if (t.tagName === 'INPUT' && t.type === 'text' && t.getAttribute('data-ent')) this._openEntDrop(t);
      else this._closeEntDrops();
    };
    this.addEventListener('focusin', this._focusinH);
    // Tap/Klick auf einen Listeneintrag uebernimmt die Entity sofort.
    // Primaer ueber pointerdown/pointerup mit Bewegungs-Schwelle: Android
    // unterdrueckt den click auf Items in scrollbaren Containern bzw. bei
    // offenem Tastatur-Layout teils zuverlaessig - pointer-Events feuern
    // hier aber sauber (Scrollgeste => pointercancel bzw. Bewegung > 10px).
    // Der click-Handler bleibt Fallback fuer Browser ohne Pointer-Events
    // (Dedupe ueber _lastSelAt).
    const dropItemOf = (t) => (t && t.closest ? t.closest('.pvc-di') : null);
    const pickFrom = (it) => {
      const drop = it.parentElement;
      if (!drop) return; // Item inzwischen detached (Schutz)
      const inp = this.querySelector('input[data-kind="entities"][data-key="' + drop.getAttribute('data-for') + '"]');
      if (inp) { this._selectEntItem(inp, it); this._lastSelAt = Date.now(); }
    };
    this._dropPdH = (e) => {
      this._pdItem = dropItemOf(e.target);
      this._pdX = e.clientX; this._pdY = e.clientY;
    };
    this._dropPmH = (e) => {
      if (this._pdItem && (Math.abs(e.clientX - this._pdX) > 10 || Math.abs(e.clientY - this._pdY) > 10)) this._pdItem = null;
    };
    this._dropPuH = (e) => {
      const it = this._pdItem;
      this._pdItem = null;
      if (!it || dropItemOf(e.target) !== it) return;
      pickFrom(it);
    };
    this._dropPcH = () => { this._pdItem = null; };
    this.addEventListener('pointerdown', this._dropPdH);
    this.addEventListener('pointermove', this._dropPmH);
    this.addEventListener('pointerup', this._dropPuH);
    this.addEventListener('pointercancel', this._dropPcH);
    this._dropClkH = (e) => {
      if (Date.now() - (this._lastSelAt || 0) < 600) return; // schon per pointerup ueberommen
      const it = dropItemOf(e.target);
      if (it) pickFrom(it);
    };
    this.addEventListener('click', this._dropClkH);
    // Sicherheitsnetz fuer Browser, die Buttons beim Klick nicht fokussieren
    // (dann gibt es kein blur/change): Ein Klick ausserhalb des Editors nimmt
    // offene Eingaben mit ueber, damit der Speichern-Button sie nicht verliert.
    this._outsideCommit = (e) => {
      // In HA liegt der Editor in einem Shadow-Root: am document-Listener ist
      // e.target auf den Shadow-Host retargeted, und this.contains(host) ist
      // false - das wuerde bei JEDEM Tap inside den Editor die offene Liste
      // schliessen (Item detachen) und die Item-Uebernahme unmoeglich machen.
      // composedPath() liefert den echten Pfad ueber die Shadow-Grenze.
      const path = e.composedPath ? e.composedPath() : null;
      const inside = (path && path.length) ? path.indexOf(this) !== -1 : this.contains(e.target);
      if (inside) return;
      this._closeEntDrops();
      if (!this._draft || this._draft.size === 0) return;
      for (const t of Array.from(this._draft)) this._commitText(t);
    };
    document.addEventListener('pointerdown', this._outsideCommit, true);
  }

  // Schreibt den Wert eines Draft-Felds in die Config (leer => Loeschen) und
  // meldet sie. Mehrfachaufrufe (z.B. Enter + anschliessendes blur) sind
  // wirkungslos, da das Feld nach dem Uebernehmen nicht mehr im Draft ist.
  _commitText(t) {
    if (!this._draft || !this._draft.has(t)) return;
    this._draft.delete(t);
    const kind = t.getAttribute('data-kind');
    const key = t.getAttribute('data-key');
    if (!kind || !key) return;
    const v = t.value;
    if (v === '') this._ecDel(this._config, [kind, key]);
    else this._ecSet(this._config, [kind, key], v);
    this._fire();
  }

  disconnectedCallback() {
    if (this._outsideCommit) document.removeEventListener('pointerdown', this._outsideCommit, true);
    if (this._focusinH) { this.removeEventListener('focusin', this._focusinH); this._focusinH = null; }
    for (const [ev, key] of [['pointerdown', '_dropPdH'], ['pointermove', '_dropPmH'], ['pointerup', '_dropPuH'], ['pointercancel', '_dropPcH'], ['click', '_dropClkH']]) {
      if (this[key]) { this.removeEventListener(ev, this[key]); this[key] = null; }
    }
  }
}
if (!customElements.get('pv-flow-card')) customElements.define('pv-flow-card', PvFlowCard);
if (!customElements.get('pv-flow-card-editor')) customElements.define('pv-flow-card-editor', PvFlowCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'pv-flow-card', name: 'PV Flow Card', description: 'Animierter PV-Energiefluss mit Speicher' });
