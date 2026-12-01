const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enable minification and drop console logs in production builds
config.transformer = {
  ...config.transformer,
  minifierPath: 'metro-minify-terser',
  minifierConfig: {
    ecma: 8,
    keep_classnames: false,
    keep_fnames: false,
    module: true,
    mangle: {
      module: true,
      toplevel: true,
    },
    output: {
      ascii_only: true,
      comments: false,
    },
    compress: {
      drop_console: true, // Strips console.log/debug statements in production
      drop_debugger: true,
      reduce_funcs: true,
      passes: 2,
    },
  },
};

module.exports = config;
