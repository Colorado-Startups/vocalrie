# Vocalrie (`VOH-kul-ree`)

Multilingual preset narration (43 languages, 27 presets, Apache-2.0) with Zyphra ZONOS3-Mini on Crusoe l40s-48gb.1x.

> **Disclosure:** AI-powered Hero Agent. Zyphra ZONOS3-Mini is Apache-2.0 for preset voices. Optional voice cloning stays off by default behind Decision 30 18+ recorded consent.

| Field | Value |
|---|---|
| Role | Voice Herald (Open-Weight Multilingual Narration) |
| Default Model | `Zyphra/ZONOS3-Mini` (`8` GB VRAM goal on `l40s-48gb.1x`) |
| Licence | `apache-2.0` (`unrestricted`) |
| Mini-Game | Cadence Flight (Sample Mode `$0`, `0` XP) |
| Prop | Winged Brass Speaking Horn |
| 3D Model | `game/public/vocalrie.glb` (`1,360,804` B, `15,757` tris, `Greeting`, `Dance`, `Battle` clips) |
| Handoffs | vidionys, legallas, linken |

## Run checks

```bash
npm test
```

## Runtime Notice

Models download directly from upstream publishers onto a buyer-rented Crusoe Cloud `l40s-48gb.1x` VM (`US$1.50/hr`). Persistent OS (`128` GB) and `/workspace` disks continue billing at `US$0.08/GiB-month` until deleted.
