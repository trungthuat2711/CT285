USE quanly_nhahang;

ALTER TABLE NhanVien
  ADD COLUMN email VARCHAR(254) NULL UNIQUE;

CREATE TABLE IF NOT EXISTS PasswordResetToken (
  ma_reset BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_tk INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ma_tk) REFERENCES TaiKhoan(ma_tk) ON DELETE CASCADE,
  INDEX idx_password_reset_account_created (ma_tk, created_at)
);
