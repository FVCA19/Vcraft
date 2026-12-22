const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  if (!value.trim()) return 'Vui lòng nhập email.';
  if (!EMAIL_PATTERN.test(value.trim())) return 'Email không đúng định dạng.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.';
  if (value.length > 72) return 'Mật khẩu tối đa 72 ký tự.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Mật khẩu cần có chữ cái và chữ số.';
  return null;
}

export function validateFullName(value: string): string | null {
  if (value.trim().length < 2) return 'Họ tên cần ít nhất 2 ký tự.';
  if (value.trim().length > 120) return 'Họ tên tối đa 120 ký tự.';
  return null;
}
