// Page addresses can be typed by hand, so odd values must not break a list.

export const pageFrom = (value?: string) =>
  Math.min(Math.max(1, parseInt(value ?? '') || 1), 100_000);

/** An id that matches nothing when the value is not a valid number. */
export const idFrom = (value: string) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id < 2 ** 31 ? id : 0;
};
