// Ưu tiên Wi-Fi trên laptop có nhiều card mạng ảo.
import { networkInterfaces } from 'node:os';
import { config } from '../config/index.js';

/**
 * Chọn địa chỉ IPv4 trong LAN, ưu tiên Wi-Fi.
 * @param {ReturnType<typeof networkInterfaces>} [interfaces] Các card mạng.
 * @returns {string|undefined} Địa chỉ tìm được nếu có.
 */
export function lanIp(interfaces = networkInterfaces()) {
  const choices = Object.entries(interfaces)
    .filter(([name]) => !/vmware|virtual|vethernet|docker|loopback|vpn|^tun|^br-/i.test(name))
    .flatMap(([name, addresses]) => addresses
      .filter(a => !a.internal && a.family === 'IPv4' && !a.address.startsWith('169.254.'))
      .map(a => ({ address: a.address, wifi: /wi-?fi|wireless|^wl|^en0$/i.test(name) })));
  return (choices.find(a => a.wifi) ?? choices[0])?.address;
}

const ip = lanIp();
export const lanUrl = ip && `http://${ip}:${config.port}`;
export const baseUrl = config.baseUrl.replace(/\/+$/, '') ||
  lanUrl || `http://localhost:${config.port}`;
