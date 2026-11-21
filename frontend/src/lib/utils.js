import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...a) => twMerge(clsx(a));
export const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
export const TRANG_THAI_MON = {
  cho_gui: ['Chờ gửi', 'secondary'], da_gui: ['Đã gửi bếp', 'blue'], dang_che_bien: ['Đang chế biến', 'amber'],
  san_sang: ['Sẵn sàng', 'green'], da_phuc_vu: ['Đã phục vụ', 'green'], huy: ['Đã hủy', 'destructive']
};
export const TRANG_THAI_BAN = { trong: 'Trống', da_dat: 'Đã đặt', co_khach: 'Có khách' };
// Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
export const toSql = (v) => (v ? v.replace('T', ' ') + (v.length === 16 ? ':00' : '') : '');
export const toInput = (s) => (s ? s.slice(0, 16).replace(' ', 'T') : '');
export const fmtDT = (s) => (s ? `${s.slice(11, 16)} ${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
export const fmtD = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
