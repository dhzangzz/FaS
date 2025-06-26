import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';

const production = !process.env.ROLLUP_WATCH;

export default [
  // ES modules build
  {
    input: 'src/index.js',
    output: {
      file: 'dist/index.esm.js',
      format: 'es',
      sourcemap: true
    },
    plugins: [
      resolve({ browser: true }),
      commonjs(),
      production && terser()
    ],
    external: ['@simplewebauthn/browser']
  },
  
  // CommonJS build
  {
    input: 'src/index.js',
    output: {
      file: 'dist/index.js',
      format: 'cjs',
      sourcemap: true,
      exports: 'default'
    },
    plugins: [
      resolve({ browser: true }),
      commonjs(),
      production && terser()
    ],
    external: ['@simplewebauthn/browser']
  },
  
  // UMD build for browsers
  {
    input: 'src/index.js',
    output: {
      file: 'dist/index.umd.js',
      format: 'umd',
      name: 'FaSSDK',
      sourcemap: true,
      globals: {
        '@simplewebauthn/browser': 'SimpleWebAuthnBrowser'
      }
    },
    plugins: [
      resolve({ browser: true }),
      commonjs(),
      production && terser()
    ],
    external: ['@simplewebauthn/browser']
  },
  
  // React build (simplified)
  {
    input: 'src/react-simple.js',
    output: {
      file: 'dist/react.js',
      format: 'es',
      sourcemap: true
    },
    plugins: [
      resolve({ browser: true }),
      commonjs(),
      production && terser()
    ],
    external: ['react', 'react-dom', '@simplewebauthn/browser', './index.js']
  }
]; 