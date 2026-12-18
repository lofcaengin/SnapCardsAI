const Module = require('module');
const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

const srcRoot = path.resolve(__dirname, '../src');
const compile = Module._extensions['.js'];

Module._extensions['.js'] = function compileAppSource(module, filename) {
  if (!filename.startsWith(srcRoot + path.sep)) {
    return compile(module, filename);
  }

  const source = fs.readFileSync(filename, 'utf8');
  const transformed = babel.transformSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    presets: [[require('babel-preset-react-app'), { runtime: 'automatic' }]],
    sourceMaps: 'inline',
  });
  module._compile(transformed.code, filename);
};
