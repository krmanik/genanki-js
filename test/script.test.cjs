// dist/genanki.js is meant for <script> tags, run it in a context with the browser globals
const test = require("node:test")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const JSZip = require("jszip")
const initSqlJs = require("sql.js/dist/sql-wasm-inline.js")
const { defineTests } = require("./helpers.cjs")

const context = vm.createContext({ JSZip, initSqlJs, console, setTimeout, Uint8Array, ArrayBuffer, Promise })
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "dist", "genanki.js"), "utf8"), context)

defineTests(test, "<script>", vm.runInContext("genanki", context))

test("<script>: defines the classes as globals", () => {
    for (const name of ["Model", "ClozeModel", "Deck", "Package", "sha256"]) {
        if (vm.runInContext(`typeof ${name}`, context) !== "function") {
            throw new Error(name + " is not a global")
        }
    }
})
