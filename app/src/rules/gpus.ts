// Graphics cards in the list. L × H × T, mm; sources in the i18n keys (src*). Pure data.
import type { Key } from '../i18n/ru';

export interface Gpu {
  id: string;
  name: string;
  /** Short name for the 3D label. */
  short?: string;
  /** Length, height (spec), thickness, mm. In the model the card edge sits at z = 17.4 + H, as with the 5070 FE. */
  L: number;
  H: number;
  T: number;
  fans: number;
  /** Founders Edition: flow-through, drawn with the FE model scaled to L × H. */
  fe?: boolean;
  /** Room the power plug needs with its cable bend, mm (assumption). */
  need: number;
  col?: number;
  src: Key;
  url?: string;
  /** Total graphics power and NVIDIA's recommended system PSU, W (spec). */
  tgp?: number;
  rec?: number;
}

export const GPUS: Gpu[] = [
  { id: 'fe5070', name: 'RTX 5070 Founders Edition', short: 'RTX 5070 FE', L: 242, H: 112, T: 40, fans: 2, fe: true, need: 20, src: 'srcNv', tgp: 250, rec: 650, url: 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5070-family/' },
  { id: 'ventus5070', name: 'MSI RTX 5070 Ventus 2X OC', L: 236, H: 126, T: 50, fans: 2, need: 35, src: 'srcMsi', url: 'https://www.msi.com/Graphics-Card/GeForce-RTX-5070-12G-VENTUS-2X-OC/Specification' },
  { id: 'prime5070', name: 'ASUS Prime RTX 5070 OC', L: 304, H: 126, T: 50, fans: 3, need: 35, src: 'srcAsus', url: 'https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5070-o12g/' },
  { id: 'fe5080', name: 'RTX 5080 Founders Edition', short: 'RTX 5080 FE', L: 304, H: 137, T: 40, fans: 2, fe: true, need: 20, src: 'src5080', tgp: 360, rec: 850, url: 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5080/' },
  { id: 'fe5090', name: 'RTX 5090 Founders Edition', short: 'RTX 5090 FE', L: 304, H: 137, T: 40, fans: 2, fe: true, need: 20, src: 'src5090', tgp: 575, rec: 1000, url: 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/' },
  { id: 'pulse9070xt', name: 'Sapphire Pulse RX 9070 XT', L: 320, H: 120.25, T: 61.6, fans: 3, need: 35, src: 'srcPulse', url: 'https://pcper.com/2025/04/sapphire-pulse-amd-radeon-rx-9070-xt-review/' },
  { id: 'tuf5070ti', name: 'ASUS TUF RTX 5070 Ti', L: 329, H: 140, T: 62.5, fans: 3, need: 35, src: 'srcAsus', url: 'https://www.asus.com/motherboards-components/graphics-cards/tuf-gaming/tuf-rtx5070ti-16g-gaming/techspec/' },
  { id: 'custom', name: '', L: 280, H: 120, T: 50, fans: 3, need: 35, src: 'srcCustom' },
];

export const gpuById = (id: string): Gpu => GPUS.find((g) => g.id === id) ?? GPUS[0];

/** Own PSU: Thermaltake Toughpower SFX 750 W. */
export const OWN_PSU_W = 750;
