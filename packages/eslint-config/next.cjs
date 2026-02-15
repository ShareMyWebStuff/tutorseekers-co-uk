const base = require("./base.cjs");
const nextVitals = require("eslint-config-next/core-web-vitals");
const nextTypeScript = require("eslint-config-next/typescript");

module.exports = [...base, ...nextVitals, ...nextTypeScript];