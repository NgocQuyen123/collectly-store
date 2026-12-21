const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const UNITS = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ", " triệu tỷ"];

/** Đọc một nhóm 3 chữ số; `full` = có nhóm lớn hơn đứng trước nên phải đọc cả hàng trăm. */
function readGroup(value: number, full: boolean) {
  const hundreds = Math.floor(value / 100);
  const tens = Math.floor(value / 10) % 10;
  const ones = value % 10;
  const words: string[] = [];
  if (hundreds || full) words.push(DIGITS[hundreds], "trăm");
  if (tens > 1) words.push(DIGITS[tens], "mươi");
  else if (tens === 1) words.push("mười");
  else if (ones && words.length) words.push("linh");
  if (ones === 1 && tens > 1) words.push("mốt");
  else if (ones === 5 && tens > 0) words.push("lăm");
  else if (ones === 4 && tens > 1) words.push("tư");
  else if (ones) words.push(DIGITS[ones]);
  return words.join(" ");
}

/** Số tiền VND nguyên, không âm → chữ tiếng Việt, ví dụ "Hai mươi lăm nghìn đồng". */
export function moneyInWords(amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0) return "";
  const groups: number[] = [];
  for (let rest = amount; rest > 0; rest = Math.floor(rest / 1000)) groups.push(rest % 1000);
  const text = groups
    .map((group, index) => (group ? readGroup(group, index < groups.length - 1) + UNITS[index] : ""))
    .reverse()
    .filter(Boolean)
    .join(" ");
  const words = `${text || DIGITS[0]} đồng`;
  return words.charAt(0).toUpperCase() + words.slice(1);
}
