export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "$1,200", "10 gold" or "$6,800 + 4 gold". */
export const priceText = (cash: number, gold: number) => [cash ? money(cash) : '', gold ? `${gold} gold` : ''].filter(Boolean).join(' + ');
