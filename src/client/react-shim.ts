// Runtime bridge: `require` is the module-loader factory parameter, which
// resolves 'react' against the Harness browser module table at runtime.
// We call it through an indirect reference so esbuild does NOT statically
// resolve/alias this call (a direct require('react') would be rewritten into a
// circular self-import because 'react' is aliased to this very file).
declare const require: (id: string) => any;

const runtimeRequire: (id: string) => any = require;
const R: any = runtimeRequire('react');

export default R;
export const useState = R.useState;
export const useEffect = R.useEffect;
export const useRef = R.useRef;
export const useMemo = R.useMemo;
export const useCallback = R.useCallback;
export const useSyncExternalStore = R.useSyncExternalStore;
export const createElement = R.createElement;
export const Fragment = R.Fragment;