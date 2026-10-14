// Metro: ให้ไฟล์ .db (หะดีษที่ฝังในแอป — สร้างด้วย bun scripts/build-bundle.ts) เป็น asset
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push("db");
module.exports = config;
