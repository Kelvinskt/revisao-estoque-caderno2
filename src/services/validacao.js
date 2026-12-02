import { HttpError } from './erros.js';

export const MAX_INT = 2147483647;

export function inteiro(valor, nome, minimo = 1, maximo = MAX_INT) {
  if (typeof valor === 'string' && /^\d+$/.test(valor)) valor = Number(valor);
  if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
    throw new HttpError(400, nome + ' precisa ser um inteiro entre ' + minimo + ' e ' + maximo + '.');
  }
  return valor;
}

export function inicioDoDia(valor, nome) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    throw new HttpError(400, 'Use AAAA-MM-DD no campo ' + nome + '.');
  }
  const data = new Date(valor + 'T00:00:00.000Z');
  if (Number.isNaN(data.valueOf()) || data.toISOString().slice(0, 10) !== valor) {
    throw new HttpError(400, 'Data inválida no campo ' + nome + '.');
  }
  return data;
}
