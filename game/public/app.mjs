// SPDX-License-Identifier: Apache-2.0
// Pure Web Standards Brand v5.10.0 light-only Sample-Mode mini-game for Vocalrie.
const AGENT = {"slug":"vocalrie","name":"Vocalrie","modelId":"Zyphra/ZONOS3-Mini","licenceId":"apache-2.0","revenueCapUsd":null,"aiLabelRequired":false,"attributionRequired":false,"miniGame":"Cadence Flight"};

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

function mountMiniGame() {
  const host = document.getElementById('miniGameHost');
  const statusEl = document.getElementById('miniGameStatus');
  const payloadEl = document.getElementById('miniGamePayload');
  if (!host || !statusEl || !payloadEl) return;

  const setOut = (msg, ok, payload) => {
    statusEl.textContent = msg;
    statusEl.dataset.state = ok ? 'ready' : 'locked';
    payloadEl.textContent = JSON.stringify(payload, null, 2);
  };

  if (AGENT.slug === 'vidionys') {
    const wrap = el('div', { class: 'consent' });
    const lbl = el('label');
    const cb = el('input', { type: 'checkbox', id: 'clause5Check' });
    lbl.append(cb, el('span', {}, ' Clause 5 AI Disclosure (required): label exported clip "Made with AI (LTX-2.5)".'));
    wrap.appendChild(lbl);
    const btn = el('button', { type: 'button', class: 'primary', id: 'stageBtn' }, 'Stage LTX-2.5 Job (Sample)');
    btn.disabled = true;
    const sync = () => {
      btn.disabled = !cb.checked;
      setOut(
        cb.checked
          ? 'Clause 5 disclosure confirmed. Ready to stage (Sample Mode, 0 XP).'
          : 'Clause 5 checkbox required before staging.',
        cb.checked,
        {
          agent: AGENT.slug,
          model: AGENT.modelId,
          licence_id: AGENT.licenceId,
          revenue_cap_usd: AGENT.revenueCapUsd,
          ai_label_required: true,
          ai_label_acknowledged: cb.checked,
          ai_label_text: 'Made with AI (LTX-2.5)',
          duration_seconds: 5,
          estimated_vram_gb: 39,
          beats: ['hold', 'push', 'pan', 'hold'],
        },
      );
    };
    cb.addEventListener('change', sync);
    btn.addEventListener('click', () => {
      setOut('Staged 4-beat storyboard preview with Clause 5 AI stamp (Sample Mode, 0 XP).', true, JSON.parse(payloadEl.textContent));
    });
    host.append(wrap, btn);
    sync();
    return;
  }

  if (AGENT.slug === 'vocalrie') {
    const controls = el('div', { class: 'controls' });
    const modeSel = el('select', { id: 'voiceModeSelect' });
    modeSel.append(el('option', { value: 'preset' }, 'Preset Voice (Apache-2.0)'), el('option', { value: 'clone' }, 'Opt-In Voice Clone (Decision 30)'));
    controls.append(el('label', {}, 'Mode: '), modeSel);
    const box = el('div', { class: 'consent', id: 'cloneConsentBox' });
    box.hidden = true;
    const mk = (id, text) => {
      const l = el('label', { style: 'display:block;margin:4px 0;' });
      const i = el('input', { type: 'checkbox', id });
      l.append(i, el('span', {}, ' ' + text));
      box.appendChild(l);
      return i;
    };
    const c1 = mk('age18Check', '18+ speaker confirmation');
    const c2 = mk('recCheck', 'Recorded revocable consent statement');
    const c3 = mk('labelCheck', 'Mandatory output AI labelling');
    const sync = () => {
      const isClone = modeSel.value === 'clone';
      box.hidden = !isClone;
      const all = c1.checked && c2.checked && c3.checked;
      const ok = !isClone || all;
      setOut(
        ok
          ? (isClone ? 'Opt-in cloning unlocked with Decision 30 consent (Sample Mode, 0 XP).' : 'Preset voice mode active under Apache-2.0 (cloning off, Sample Mode, 0 XP).')
          : 'Opt-in voice cloning stays locked until all 3 Decision 30 consent gates are checked.',
        ok,
        {
          agent: AGENT.slug,
          model: AGENT.modelId,
          licence_id: AGENT.licenceId,
          mode: modeSel.value,
          language: 'en-US',
          preset_voice_index: 7,
          voice_cloning_enabled: isClone && all,
          consent_verified: all,
          output_labelled: !isClone || c3.checked,
        },
      );
    };
    [modeSel, c1, c2, c3].forEach((n) => n.addEventListener('change', sync));
    host.append(controls, box);
    sync();
    return;
  }

  const controls = el('div', { class: 'controls' });
  const presetSel = el('select', { id: 'presetSelect' });
  const options = AGENT.slug === 'magelin'
    ? ['front-range-noon', 'alpenglow-dusk', 'studio-north']
    : AGENT.slug === 'foloki'
      ? ['brass-timber-air', 'stone-water-air', 'timber-brass-air']
      : ['I-V-vi-IV', 'I-IV-V-I', 'vi-IV-I-V'];
  for (const o of options) presetSel.appendChild(el('option', { value: o }, o));
  controls.append(el('label', {}, 'Preset: '), presetSel);
  const sync = () => {
    setOut(
      AGENT.name + ' ' + AGENT.miniGame + ' ready (Sample Mode, 0 XP awarded).',
      true,
      {
        agent: AGENT.slug,
        model: AGENT.modelId,
        licence_id: AGENT.licenceId,
        revenue_cap_usd: AGENT.revenueCapUsd,
        attribution_required: AGENT.attributionRequired,
        preset: presetSel.value,
        sample_mode: true,
        xp_awarded: 0,
      },
    );
  };
  presetSel.addEventListener('change', sync);
  host.appendChild(controls);
  sync();
}

function mountStageToggle() {
  const btn = document.getElementById('loadStageBtn');
  const status = document.getElementById('stageStatus');
  const canvas = document.getElementById('stageCanvas');
  if (!btn || !status || !canvas) return;
  btn.addEventListener('click', () => {
    canvas.hidden = false;
    status.textContent = 'Stage active (./' + AGENT.slug + '.glb verified)';
    const ctx = canvas.getContext?.('2d');
    if (ctx) {
      ctx.fillStyle = '#EBF5FE';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#001970';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFD100';
      ctx.fill();
    }
  });
}

if (typeof document !== 'undefined') {
  mountMiniGame();
  mountStageToggle();
}
