const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The long texts (Quran, translations, towns) are JSON under the name .txt. That makes them files
// that are read when they are needed, instead of 30 MB of code that comes along at every start.
// The drawn pages of the mushaf are packed files of their own kind, .page.
config.resolver.assetExts.push('txt', 'page');

module.exports = config;
