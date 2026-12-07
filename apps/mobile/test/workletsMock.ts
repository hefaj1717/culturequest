/** Jest stand-in for react-native-worklets: everything runs synchronously on the JS thread. */
export const scheduleOnRN = <A extends unknown[]>(
  fn: (...args: A) => unknown,
  ...args: A
): void => {
  fn(...args);
};
export const runOnJS =
  <A extends unknown[], R>(fn: (...args: A) => R) =>
  (...args: A): R =>
    fn(...args);
