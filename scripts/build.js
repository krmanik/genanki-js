#!/usr/bin/env node
/**
 * Bundle the files in genanki/ into
 *
 *   dist/genanki.js   <script> build. Defines Model, ClozeModel, Deck, Package, ... and a
 *                     `genanki` namespace as globals. Uses the global sql.js and JSZip.
 *   dist/genanki.mjs  ES module build: import { Model, Deck, Package } from "genanki-js"
 *   dist/genanki.cjs  CommonJS build:  const { Model, Deck, Package } = require("genanki-js")
 *
 * The npm builds load jszip and sql.js from node_modules, so nothing has to be configured.
 * dist/genanki.js is also copied to the demo and sample folders.
 *
 * Usage: node scripts/build.js
 */
const fs = require("fs")
const path = require("path")

const root = path.join(__dirname, "..")

// order matters, later files use earlier ones
const files = [
    "license.js",
    "anki_hash.js",
    "model.js",
    "default.js",
    "deck.js",
    "note.js",
    "package.js",
    "sha256.js",
    "apkg_schema.js",
    "apkg_col.js",
]

const exportNames = [
    "Model",
    "ClozeModel",
    "Deck",
    "Note",
    "Package",
    "setSqlJs",
    "ankiHash",
    "sha256",
    "MODEL_STD",
    "MODEL_CLOZE",
]

// keep js-sha256 local to the bundle: do not create globals, do not use
// Node.js crypto and do not register it as a CommonJS/AMD module
function wrapSha256(src) {
    return `var sha256 = (function () {
  var module = { exports: {} }, define, process;
${src}
  return module.exports;
})();`
}

function read(file) {
    const src = fs.readFileSync(path.join(root, "genanki", file), "utf8").replace(/\s+$/, "")
    return file === "sha256.js" ? wrapSha256(src) : src
}

const source = files.map(read).join("\n")
const names = exportNames.join(", ")

const loadSqlJs = (load) => `
genankiDeps.JSZip = JSZip
// sql.js is only loaded when the first package is generated.
// The sql-wasm-inline build is used because it embeds the .wasm file, so no
// locateFile configuration is needed. Call setSqlJs(SQL) to use another build.
genankiDeps.loadSqlJs = () => ${load}.then(m => (m.default || m)())`

const builds = {
    "genanki.js": `${source}

// namespace for the <script> build, e.g. new genanki.Model({...})
var genanki = { ${names} }
`,

    "genanki.mjs": `${source}
${loadSqlJs(`import("sql.js/dist/sql-wasm-inline.js")`)}

export { ${names} }
export default { ${names} }
`,

    "genanki.cjs": `"use strict";
${source}
${loadSqlJs(`Promise.resolve().then(() => require("sql.js/dist/sql-wasm-inline.js"))`)}

module.exports = { ${names} }
`,
}

builds["genanki.mjs"] = `import JSZip from "jszip"\n` + builds["genanki.mjs"]
builds["genanki.cjs"] = builds["genanki.cjs"].replace(`"use strict";\n`, `"use strict";\nconst JSZip = require("jszip")\n`)

fs.mkdirSync(path.join(root, "dist"), { recursive: true })
for (const [name, content] of Object.entries(builds)) {
    fs.writeFileSync(path.join(root, "dist", name), content)
    console.log("dist/" + name)
}

for (const dir of ["docs/demo/js/anki", "sample/js/anki"]) {
    fs.copyFileSync(path.join(root, "dist", "genanki.js"), path.join(root, dir, "genanki.js"))
    console.log(dir + "/genanki.js")
}
