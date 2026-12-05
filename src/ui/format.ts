export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
