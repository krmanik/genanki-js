#!/usr/bin/env node
/**
 * Copy the third party libraries used by the demo and sample folders from node_modules.
 * Usage: npm install && node scripts/vendor.js
 */
const fs = require("fs")
const path = require("path")

const root = path.join(__dirname, "..")
const modules = path.join(root, "node_modules")

const files = {
    // single file sql.js build with the .wasm embedded, no locateFile config needed
    "sql.js/dist/sql-wasm-inline.js": ["js/sql/sql.js"],
    "jszip/dist/jszip.min.js": ["js/jszip.min.js"],
    "file-saver/dist/FileSaver.min.js": ["js/filesaver/FileSaver.min.js"],
    "file-saver/dist/FileSaver.min.js.map": ["js/filesaver/FileSaver.min.js.map"],
}

// only used by the demo page
const demoFiles = {
    "codemirror/lib/codemirror.js": "js/codemirror/codemirror.js",
    "codemirror/lib/codemirror.css": "js/codemirror/codemirror.css",
    "codemirror/mode/javascript/javascript.js": "js/codemirror/javascript.js",
    "eruda/eruda.js": "js/eruda.js",
    "eruda/eruda.js.map": "js/eruda.js.map",
}

for (const [from, target] of Object.entries(demoFiles)) {
    fs.copyFileSync(path.join(modules, from), path.join(root, "docs/demo", target))
    console.log(`${from} -> docs/demo/${target}`)
}

for (const [from, targets] of Object.entries(files)) {
    for (const folder of ["sample", "docs/demo"]) {
        for (const target of targets) {
            const dest = path.join(root, folder, target)
            fs.mkdirSync(path.dirname(dest), { recursive: true })
            fs.copyFileSync(path.join(modules, from), dest)
            console.log(`${from} -> ${folder}/${target}`)
        }
    }
}
