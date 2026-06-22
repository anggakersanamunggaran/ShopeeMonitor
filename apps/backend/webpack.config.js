module.exports = function (options, webpack) {
  return {
    ...options,
    externals: {
      // Ignore bcrypt's optional dependencies
      'mock-aws-s3': 'mock-aws-s3',
      'aws-sdk': 'aws-sdk',
      'nock': 'nock',
    },
    plugins: [
      ...options.plugins,
      // Ignore problematic files in node-pre-gyp
      new webpack.IgnorePlugin({
        resourceRegExp: /^(@mapbox\/node-pre-gyp\/lib\/util\/nw-pre-gyp\/|aws-sdk|mock-aws-s3|nock)/,
      }),
    ],
    ignoreWarnings: [
      // Ignore warnings about optional dependencies
      /Module not found/,
      /Can't resolve/,
      /Critical dependency: the request of a dependency is an expression/,
    ],
  };
};
