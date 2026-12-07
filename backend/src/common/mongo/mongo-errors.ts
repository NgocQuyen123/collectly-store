/** Lỗi trùng khoá unique của MongoDB (E11000). */
export function isDuplicateKey(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
