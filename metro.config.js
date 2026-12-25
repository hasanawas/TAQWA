const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The long texts (Quran, translations, towns) are JSON under the name .txt. That makes them files
// that are read when they are needed, instead of 30 MB of code that comes along at every start.
config.resolver.assetExts.push('txt');

module.exports = config;
