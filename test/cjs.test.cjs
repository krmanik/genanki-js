const test = require("node:test")
const { defineTests } = require("./helpers.cjs")

defineTests(test, "CommonJS", require("genanki-js"))
