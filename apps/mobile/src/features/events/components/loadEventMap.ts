/**
 * The map's native module is loaded only when someone opens the map, never on app start.
 * Kept in its own module so Jest (which cannot run dynamic `import()`) can swap it in
 * jest.setup.ts.
 */
export const loadEventMap = () => import('./EventMap');
