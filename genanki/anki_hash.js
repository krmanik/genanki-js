const BASE91_TABLE = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's',
  't', 'u', 'v', 'w', 'x', 'y', 'z', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '0', '1', '2', '3', '4',
  '5', '6', '7', '8', '9', '!', '#', '$', '%', '&', '(', ')', '*', '+', ',', '-', '.', '/', ':',
  ';', '<', '=', '>', '?', '@', '[', ']', '^', '_', '`', '{', '|', '}', '~']

function ankiHash(fields) {
  const str = fields.join('__')
  const h = sha256.create();
  h.update(str)
  const hex = h.digest()

  // The first 8 bytes of the digest form a big-endian unsigned 64-bit integer,
  // which is converted to the weird base91 format that Anki uses.
  // Long division over the byte array is used instead of BigInt, because
  // BigInt (and the `0n` literal syntax) is not supported on older Safari / iOS.
  const digits = hex.slice(0, 8)
  let rv_reversed = []
  while (digits.some(d => d !== 0)) {
    let remainder = 0
    for (let i = 0; i < digits.length; i++) {
      const acc = remainder * 256 + digits[i]
      digits[i] = Math.floor(acc / 91)
      remainder = acc % 91
    }
    rv_reversed.push(BASE91_TABLE[remainder])
  }

  return rv_reversed.reverse().join('')
}