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


/** Comprueba que una selección sigue celdas vecinas en una sola línea recta. */
export function isStraightSelection(indices: readonly number[], width = 10): boolean {
  if (!Number.isInteger(width) || width < 1) return false;
  if (indices.some((index) => !Number.isInteger(index) || index < 0 || index >= width * width)) return false;
  if (new Set(indices).size !== indices.length) return false;
  if (indices.length < 2) return true;

  const firstRow = Math.floor(indices[0] / width);
  const firstColumn = indices[0] % width;
  const secondRow = Math.floor(indices[1] / width);
  const secondColumn = indices[1] % width;
  const rowStep = secondRow - firstRow;
  const columnStep = secondColumn - firstColumn;
  if (Math.abs(rowStep) > 1 || Math.abs(columnStep) > 1 || (rowStep === 0 && columnStep === 0)) return false;

  for (let index = 2; index < indices.length; index += 1) {
    const previousRow = Math.floor(indices[index - 1] / width);
    const previousColumn = indices[index - 1] % width;
    const row = Math.floor(indices[index] / width);
    const column = indices[index] % width;
    if (row - previousRow !== rowStep || column - previousColumn !== columnStep) return false;
  }
  return true;
}
