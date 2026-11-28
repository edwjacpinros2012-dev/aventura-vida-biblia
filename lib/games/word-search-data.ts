export const WORD_SEARCH_BOARDS = [
  ["AMORQZKLPV", "FENUBESDAR", "LUZCAMINOS", "PAZSEMILLA", "DAVIDRUTAS", "NOEESPERAN", "VIDAESTREL", "REYAMIGOSX", "ORACIONFEY", "SERVICIOLU"],
  ["AMORLUCESX", "FESENDEROS", "LUZAMIGOSX", "PAZJARDINX", "DAVIDNUBES", "NOEESPERAN", "VIDAESTREL", "REYAMIGOSX", "ORACIONFEY", "SERVICIOLU"],
] as const;

export const WORD_SEARCH_LEVELS = {
  Inicial: ["AMOR", "FE", "LUZ", "PAZ"],
  Explorador: ["AMOR", "FE", "LUZ", "PAZ", "DAVID", "NOE"],
} as const;

export function wordExists(board: readonly string[], word: string): boolean {
  const size = board.length;
  if (!size || board.some((row) => row.length !== size)) return false;
  const directions = [-1, 0, 1] as const;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      for (const rowStep of directions) {
        for (const columnStep of directions) {
          if (rowStep === 0 && columnStep === 0) continue;
          const endRow = row + (word.length - 1) * rowStep;
          const endColumn = column + (word.length - 1) * columnStep;
          if (endRow < 0 || endRow >= size || endColumn < 0 || endColumn >= size) continue;
          let matches = true;
          for (let index = 0; index < word.length; index += 1) {
            if (board[row + index * rowStep][column + index * columnStep] !== word[index]) {
              matches = false;
              break;
            }
          }
          if (matches) return true;
        }
      }
    }
  }
  return false;
}
